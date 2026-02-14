module.exports = {
  apps: [
    {
      name: "ticket-backend",
      cwd: "./apps/backend",
      script: "dist/index.js"
    },
    {
      name: "ticket-dashboard",
      cwd: "./apps/dashboard",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000"
    }
  ]
};
