# Task 2.b — Observed Application Behaviour (Submission Summary)

## Architecture Overview
- **Metrics Collection:** Prometheus (`prometheus.yml`) scrapes the Cats vs Dogs application's `/metrics` endpoint every 5 seconds and uses **Blackbox Exporter** (`prom/blackbox-exporter`) to probe `/healthz` (`probe_success`).
- **Alerting:** `alert_rules.yml` defines three alert rules (`CatsVsDogsAppDown`, `CatsVsDogsHighMemory`, `CatsVsDogsHighTraffic`) routed to **Alertmanager** (`alertmanager.yml`), which delivers JSON alert notifications to the operations webhook (`/alert-webhook`).
- **Visualization:** **Grafana** displays live Application Availability (`app_up`, `probe_success`), HTTP Request Rate (`rate(http_requests_total[1m])`), CPU Usage (`rate(process_cpu_seconds_total[1m])`), Memory Consumption (`process_resident_memory_bytes`), and Cats vs Dogs vote counts.

## Observed Behaviour During Simulation
1. **Normal Operation:**
   - `app_up` and `probe_success` remain steady at `1` (`UP`).
   - Resident memory stays baseline (~35–45 MiB) and CPU rate remains near zero under light voting traffic.
2. **Resource Spike (`/simulate-load`):**
   - Repeated load requests increased the HTTP request rate above `2 req/s`, spiked CPU utilization (`process_cpu_seconds_total` rate), and allocated memory buffers pushing RSS memory above the `60 MiB` threshold.
   - Prometheus transitioned `CatsVsDogsHighMemory` and `CatsVsDogsHighTraffic` to `FIRING` after the `10s` evaluation window.
3. **Application Failure (`/simulate-failure`):**
   - `/healthz` began returning HTTP `500` and `app_up` dropped to `0`.
   - Both the application metric (`app_up == 0`) and Blackbox probe (`probe_success == 0`) triggered `CatsVsDogsAppDown` (`critical`), which appeared in Alertmanager (`http://localhost:9093`) and dispatched a firing webhook notification.
4. **Recovery (`/simulate-recover`):**
   - Health restored to HTTP `200`, `app_up` returned to `1`, allocated memory buffers were released, and Alertmanager dispatched a `resolved` notification.
