// Run once from the project folder: node setup-deploy.mjs
import fs from "node:fs";
import path from "node:path";

if (!fs.existsSync("server/index.js"))
  throw new Error("Run this inside your project folder");
const read = (f) => fs.readFileSync(f, "utf8");
const write = (f, s) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, s);
  console.log("wrote", f);
};

// 1. Frontend: call the API on the same address as the page
for (const f of fs.readdirSync("src", { recursive: true })) {
  const p = path.join("src", f);
  if (!/\.(tsx?|jsx?)$/.test(p)) continue;
  const s = read(p);
  if (s.includes("http://localhost:5035"))
    write(p, s.replaceAll("http://localhost:5035", ""));
}

// 2. Keep "npm run dev" working
let v = read("vite.config.ts");
if (!v.includes("proxy"))
  write(
    "vite.config.ts",
    v.replace(
      /server:\s*\{/,
      'server: {\n    proxy: { "/api": "http://localhost:5035" },',
    ),
  );

// 3. Backend: read secrets from the environment and serve the built frontend
let s = read("server/index.js");
s = s.replace(
  /process\.env\.GEMINI_API_KEY\s*\|\|\s*["'][^"']*["']/,
  "process.env.GEMINI_API_KEY",
);
s = s.replace(
  /const JWT_SECRET = .*;/,
  "const JWT_SECRET = process.env.JWT_SECRET;",
);
s = s.replace(
  /const MONGODB_URI = .*;/,
  "const MONGODB_URI = process.env.MONGODB_URI;",
);
if (!s.includes('express.static("dist")')) {
  s = s.replace(
    "app.use(express.json());",
    'app.use(express.json());\napp.use(express.static("dist"));',
  );
  s = s.replace(
    "app.listen(PORT",
    '// Page refresh on any frontend route\napp.get(/^\\/(?!api\\/).*/, (req, res) => res.sendFile("index.html", { root: "dist" }));\n\napp.listen(PORT',
  );
}
write("server/index.js", s);

// 4. Deployment files
write(
  ".dockerignore",
  "node_modules\ndist\n.env\n.env.*\n.git\n*.pem\nmednet_key*\n",
);

write(
  "Dockerfile",
  `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY --from=build /app/dist ./dist
USER node
EXPOSE 5035
CMD ["node", "server/index.js"]
`,
);

write(
  "k8s/app.yaml",
  `apiVersion: apps/v1
kind: Deployment
metadata: {name: mednet}
spec:
  replicas: 1
  selector: {matchLabels: {app: mednet}}
  template:
    metadata: {labels: {app: mednet}}
    spec:
      containers:
      - name: mednet
        image: ghcr.io/ijazmohamed63/mednet-alert:latest
        ports: [{containerPort: 5035}]
        envFrom: [{secretRef: {name: mednet-env}}]
        readinessProbe: {tcpSocket: {port: 5035}}
---
apiVersion: v1
kind: Service
metadata: {name: mednet}
spec:
  selector: {app: mednet}
  ports: [{port: 80, targetPort: 5035}]
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: {name: mednet}
spec:
  rules:
  - http:
      paths:
      - {path: /, pathType: Prefix, backend: {service: {name: mednet, port: {number: 80}}}}
`,
);

write(
  ".github/workflows/deploy.yml",
  `name: Deploy
on:
  push: {branches: [main]}
jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions: {contents: read, packages: write}
    env:
      IMAGE: ghcr.io/ijazmohamed63/mednet-alert
    steps:
    - uses: actions/checkout@v4
    - uses: docker/login-action@v3
      with:
        registry: ghcr.io
        username: \${{ github.actor }}
        password: \${{ secrets.GITHUB_TOKEN }}
    - run: |
        docker build -t $IMAGE:latest -t $IMAGE:\${{ github.sha }} .
        docker push --all-tags $IMAGE
    - uses: appleboy/scp-action@v0.1.7
      with:
        host: \${{ secrets.HOST }}
        username: \${{ secrets.USER }}
        key: \${{ secrets.SSH_KEY }}
        source: k8s/app.yaml
        target: mednet
    - uses: appleboy/ssh-action@v1.2.0
      with:
        host: \${{ secrets.HOST }}
        username: \${{ secrets.USER }}
        key: \${{ secrets.SSH_KEY }}
        script: |
          set -e
          sudo k3s kubectl apply -f mednet/k8s/app.yaml
          sudo k3s kubectl set image deployment/mednet mednet=ghcr.io/ijazmohamed63/mednet-alert:\${{ github.sha }}
          sudo k3s kubectl rollout status deployment/mednet --timeout=180s
`,
);
console.log("Done. Now run: npm run build");
