<?php
/**
 * SmartStore AI — Front End (InfinityFree/PHP compatible)
 *
 * Pure server-rendered HTML + vanilla JavaScript + Tailwind CSS (Play CDN).
 * No React, no build step. Communicates with /php/api.php through /api/*.
 *
 * Security note: this file intentionally outputs no dynamic server data beyond
 * a CSRF-free SPA bootstrapped entirely by client-side fetch() calls.
 */
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SmartStore AI — Inventory & Stock Control</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: { ink: '#1a1a1a' },
          fontFamily: { mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'] }
        }
      }
    }
  </script>
  <style>
    body { background:#fdfdfd; }
    .bento-card { background:#fff; border:2px solid #1a1a1a; box-shadow:4px 4px 0 0 #1a1a1a; border-radius:.75rem; }
    .bento-card-dark { background:#1a1a1a; color:#fff; border:2px solid #1a1a1a; box-shadow:4px 4px 0 0 #1a1a1a; border-radius:.75rem; }
    .bento-btn { border:2px solid #1a1a1a; box-shadow:2px 2px 0 0 #1a1a1a; font-weight:700; text-transform:uppercase; letter-spacing:.05em; transition:all .15s ease; }
    .bento-btn:hover { transform:translate(-1px,-1px); box-shadow:3px 3px 0 0 #1a1a1a; }
    .bento-btn:active { transform:translate(1px,1px); box-shadow:1px 1px 0 0 #1a1a1a; }
    .no-scrollbar::-webkit-scrollbar { display:none; }
    .no-scrollbar { -ms-overflow-style:none; scrollbar-width:none; }
    [hidden] { display:none !important; }
  </style>
</head>
<body class="text-ink font-sans min-h-screen flex flex-col">
  <div id="app"><!-- mounted by js/app.js --></div>

  <!-- Modal host -->
  <div id="modal-root"></div>

  <script src="js/app.js"></script>
</body>
</html>
