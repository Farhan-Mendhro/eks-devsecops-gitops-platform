# Synopsis: DevSecOps and GitOps on Amazon EKS

<img width="853" height="480" alt="DevSecOps+GitOps" src="https://github.com/user-attachments/assets/2e11f046-0f8b-437c-9753-34b160092da8" />


A React, Node.js, MongoDB and Redis app deployed to Amazon EKS. Jenkins runs CI with security scans, Argo CD delivers every change from Git, and Prometheus and Grafana monitor the cluster. Portfolio project, not a production service.

**Built with:** AWS (EKS, EC2, EBS) · Terraform · Jenkins · SonarQube · Trivy · OWASP Dependency-Check · Docker · Argo CD · Sealed Secrets · F5 NGINX Ingress · Cloudflare Tunnel · Prometheus · Grafana

## 1. How users reach the app

<img width="1200" height="360" alt="cloudflare-nginx-workflow" src="https://github.com/user-attachments/assets/188288be-0393-4beb-a290-5e9e278c3762" />


Cloudflare Tunnel → F5 NGINX Ingress → frontend → backend → MongoDB and Redis

I first exposed the app through an AWS Network Load Balancer. I then switched to a Cloudflare Quick Tunnel for a browser-trusted HTTPS link and deleted the load balancer. F5 NGINX now runs as an internal `ClusterIP` service.

<details>
<summary>Tunnel command</summary>

```bash
kubectl run synopsis-quick-tunnel \
  --namespace nginx-ingress \
  --image=cloudflare/cloudflared:latest \
  --restart=Never \
  --command -- cloudflared tunnel \
  --no-autoupdate \
  --url http://f5-nginx-nginx-ingress-controller.nginx-ingress.svc.cluster.local:80
```
</details>

## 2. Infrastructure

<img width="2284" height="818" alt="image" src="https://github.com/user-attachments/assets/1f296d54-2946-4c4d-979c-aa11bcf9761a" />


- Jenkins server: one `t3a.large` EC2 instance, provisioned with Terraform.
- Cluster: Amazon EKS in `ap-south-1` with two `t3a.large` workers in different Availability Zones.
- Add-ons: EBS CSI driver and AWS Load Balancer Controller.

## 3. CI/CD pipeline

<img width="1840" height="905" alt="image" src="https://github.com/user-attachments/assets/1e21541f-a5f3-4d77-b529-f9dbb9d161be" />


**CI (Jenkins)**
- SonarQube: checks code quality and bugs.
- Trivy: scans for vulnerabilities, misconfigurations and exposed secrets.
- OWASP Dependency-Check: finds vulnerable libraries.
- Docker: builds the images and pushes them to Docker Hub.

**CD (Jenkins)**
- Updates the image tags in the Kubernetes manifests and pushes the change to Git.

Jenkins checks for new commits every five minutes.

## 4. GitOps with Argo CD

<img width="1843" height="965" alt="Screenshot 2026-12-10 011056" src="https://github.com/user-attachments/assets/f183cc95-297c-4242-8d71-ccf809c47657" />



- Argo CD watches the `k8s/` folder on `main`.
- Automated sync, self-heal and prune keep the cluster matching Git. Manual changes get reverted.
- "Synced" does not mean "healthy". I also checked pods, events, logs and Service endpoints.

## 5. Storage and secrets

- MongoDB runs as a StatefulSet on an encrypted 10Gi `gp3` EBS volume through the EBS CSI driver. Reclaim policy is `Retain`.
- Sealed Secrets: only the encrypted file is committed to Git. The plaintext file is git-ignored.

## 6. Monitoring

<img width="1945" height="1038" alt="Screenshot 2026-12-10 011426" src="https://github.com/user-attachments/assets/bdbcbaeb-08ca-4105-984c-ed894d4efa9c" />


- Prometheus, Grafana, Alertmanager and Node Exporter installed with the `kube-prometheus-stack` Helm chart.
- Default dashboards and rules.

## 7. Problems and fixes

**MongoDB stuck in Pending**
- Cause: the EBS volume is tied to one Availability Zone. The node in that zone did not have enough unreserved CPU for MongoDB's 500m request. The other node had free CPU but was in the wrong zone.
- Checked: pod events, volume node affinity, node CPU requests against `kubectl top`.
- Fix: freed CPU on that node by running one backend replica instead of two.
- Lesson: the scheduler uses CPU requests, not actual usage. That node had about 95% of its CPU requested while real usage was low.

**Frontend returning 502 and 503**
- Cause: the backend readiness check depends on MongoDB. With the database down, the backend was Running but not Ready, so its Service had no endpoints.
- Fix: fixed MongoDB. Endpoints recovered.

**Backend could not connect to MongoDB**
- Cause: the application user and authentication database did not match the connection settings.
- Fix: created a dedicated application user and matched the connection settings.

**HTTPS failing on F5 NGINX**
- Cause: F5 rejects TLS handshakes until a default certificate is configured.
- Fix: added a temporary self-signed certificate. Browsers still showed a warning, so the final public path is the Cloudflare Tunnel.

**Removing the load balancer**
- Cause: leftover AWS annotations kept the Load Balancer Controller managing the old NLB. A Helm upgrade with `null` values failed schema validation and rolled back.
- Fix: upgraded with `ClusterIP` and empty annotation values, then confirmed through the AWS API that no Network Load Balancers remained.

## 8. Limitations

- Demo deployment, not hardened for production.
- The Cloudflare Quick Tunnel URL is temporary and can change.
- MongoDB is a single pod. The `Retain` volume is not a backup.
- The backend runs one replica and CPU requests are not yet right-sized.
