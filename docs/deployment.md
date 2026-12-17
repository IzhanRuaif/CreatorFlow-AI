# EC2 deployment notes

On a Linux EC2 host with Docker Compose, copy the repository without local secrets, data or virtual environments. Create a fresh .env on the host as described in the README. Run docker compose up -d --build and check docker compose ps and docker compose logs api. Test with curl http://127.0.0.1:8080/ on the host.

The included Nginx serves the SPA and proxies /api. The host port binds to loopback. For private testing, use SSH port forwarding to 8080. Before public use, configure HTTPS on a host reverse proxy forwarding to that loopback address, restrict inbound access and administration, and verify authenticated requests over TLS. Keep PostgreSQL private.

Before opening registration publicly, add per-user spending controls, isolate PDF parsing with resource limits, establish file retention and deletion, and test backups and restores of both volumes. Verify model availability with a sample PDF. GitHub Actions runs checks and image builds. Deployment is manual.
