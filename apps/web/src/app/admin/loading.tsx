import styles from "./admin.module.css";

export default function AdminLoading() {
  return (
    <main className={styles.dashboardShell} aria-busy="true" aria-label="Loading admin workspace">
      <aside className={styles.sidebar}>
        <div
          style={{
            height: 44,
            borderRadius: 10,
            background: "rgba(255,255,255,0.08)",
            marginBottom: 24,
          }}
        />
        <div style={{ display: "grid", gap: 10 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              style={{
                height: 36,
                borderRadius: 8,
                background: "rgba(255,255,255,0.06)",
              }}
            />
          ))}
        </div>
      </aside>
      <section className={styles.workspace}>
        <header className={styles.topbar}>
          <div style={{ width: 160, height: 18, borderRadius: 6, background: "#ece4d8" }} />
          <div style={{ width: 120, height: 32, borderRadius: 8, background: "#ece4d8" }} />
        </header>
        <div className={styles.content}>
          <div
            style={{
              height: 68,
              borderRadius: 12,
              background: "#efe8dd",
              marginBottom: 20,
            }}
          />
          <section className={styles.metricsGrid}>
            {Array.from({ length: 4 }).map((_, i) => (
              <article key={i} style={{ minHeight: 104, background: "#fffdfa" }}>
                <div style={{ width: "55%", height: 12, borderRadius: 4, background: "#ece4d8" }} />
                <div
                  style={{
                    width: "40%",
                    height: 28,
                    borderRadius: 6,
                    background: "#e4d9c8",
                    marginTop: 10,
                  }}
                />
              </article>
            ))}
          </section>
          <div
            style={{
              height: 260,
              borderRadius: 12,
              background: "#fffdfa",
              border: "1px solid #e6ded2",
              marginTop: 20,
            }}
          />
        </div>
      </section>
    </main>
  );
}
