// src/ui/styles.js — Creado por YosyGIT
export const MODAL_STYLES = `
  *{box-sizing:border-box}
  .wrap{position:fixed;inset:18px;z-index:2147483647;max-width:820px;margin:auto;max-height:calc(100vh - 36px);display:flex;flex-direction:column;background:#0f1117;color:#f3f4f6;border:1px solid #252a38;border-radius:16px;box-shadow:0 28px 70px rgba(0,0,0,.72);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow:hidden}
  .wrap[hidden]{display:none}
  .head{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 20px;background:linear-gradient(180deg,#181c28 0%,#131620 100%);border-bottom:1px solid #252a38}
  .brand-row{display:flex;align-items:center;gap:12px;min-width:0}
  .logo-box{width:40px;height:40px;border-radius:12px;background:rgba(255,42,75,.14);border:1px solid rgba(255,42,75,.35);display:grid;place-items:center;flex-shrink:0;color:#ff4764}
  .brand-text{display:flex;flex-direction:column;gap:2px;min-width:0}
  .title-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  .head h1{margin:0;font-size:16px;font-weight:700;letter-spacing:-0.01em}
  .badge-ver{font-size:11px;font-weight:700;padding:2px 7px;border-radius:999px;background:#1e2433;color:#cbd5e1;border:1px solid #30384d}
  .credit{font-size:12px;color:#9ca3af}
  .controls{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 20px;border-bottom:1px solid #232836;background:#131620}
  label.inline{display:inline-flex;align-items:center;gap:7px;font-size:13px;color:#e2e8f0;background:#0c0e14;border:1px solid #2a3040;padding:5px 10px;border-radius:10px}
  input[type="number"]{width:64px;padding:4px 6px;border-radius:6px;border:1px solid #374055;background:#161a24;color:#fff;font-weight:600;text-align:center}
  button{cursor:pointer;border:1px solid #2f3648;background:#1c2130;color:#f3f4f6;padding:8px 13px;border-radius:10px;font-weight:600;font-size:13px;transition:background .15s,border-color .15s,transform .08s}
  button:hover:not(:disabled){background:#272e42;border-color:#3d465e}
  button:active:not(:disabled){transform:translateY(1px)}
  button:disabled{opacity:.42;cursor:not-allowed}
  button.primary{background:#ff2a4b;border-color:#ff2a4b;color:#fff}
  button.primary:hover:not(:disabled){background:#ff425f;border-color:#ff425f}
  button.danger{background:#dc2626;border-color:#dc2626;color:#fff}
  button.danger:hover:not(:disabled){background:#ef4444;border-color:#ef4444}
  button.ghost{background:transparent}
  .status-box{padding:11px 20px;background:#10131a;border-bottom:1px solid #202533;display:flex;flex-direction:column;gap:8px}
  .status-top{display:flex;justify-content:space-between;align-items:center;gap:12px;font-size:13px;color:#cbd5e1}
  .prog-track{height:6px;width:100%;background:#1b202c;border-radius:999px;overflow:hidden}
  .prog-fill{height:100%;width:0%;background:linear-gradient(90deg,#ff2a4b,#ff7a59);border-radius:999px;transition:width .2s ease}
  .list{padding:14px 20px;overflow:auto;display:grid;gap:9px;flex:1}
  .row{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 14px;border:1px solid #232836;border-radius:12px;background:#151923}
  .row:hover{border-color:#323a4e}
  .row.done{opacity:.55;background:#12151e}
  .row input[type="checkbox"]{width:16px;height:16px;accent-color:#ff2a4b;cursor:pointer}
  .info{min-width:0}
  .name{font-weight:650;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .meta-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:3px}
  .tag{font-size:11px;font-weight:600;padding:2px 8px;border-radius:999px;background:#251922;color:#fda4af;border:1px solid rgba(251,113,133,.28)}
  .tag.ok{background:#13261d;color:#6ee7b7;border-color:rgba(52,211,153,.28)}
  .tag.err{background:#2a1719;color:#fca5a5;border-color:rgba(248,113,113,.32)}
  .meta{font-size:12px;color:#94a3b8}
  .row a{color:#93c5fd;text-decoration:none;font-size:12px;font-weight:600;padding:6px 10px;border-radius:8px;border:1px solid #283044;background:#191e2b}
  .row a:hover{background:#22293b;text-decoration:none}
  .empty{text-align:center;color:#94a3b8;padding:42px 18px;border:1px dashed #252b3b;border-radius:14px;background:#131720}
  .empty strong{display:block;color:#e2e8f0;font-size:15px;margin-bottom:6px}
  .foot{padding:10px 20px;font-size:12px;color:#94a3b8;background:#141822;border-top:1px solid #252a38;display:flex;justify-content:space-between;align-items:center;gap:12px}
`;