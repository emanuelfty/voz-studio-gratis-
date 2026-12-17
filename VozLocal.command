#!/bin/bash
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js no está instalado. Descárgalo desde https://nodejs.org e inténtalo de nuevo."
  read -r -p "Presiona Enter para salir..."
  exit 1
fi

if [ ! -d "node_modules" ]; then
  echo "Instalando dependencias por primera vez..."
  npm install || exit 1
fi

if [ ! -d "dist" ]; then
  echo "Compilando VozLocal por primera vez..."
  npm run build || exit 1
fi

echo "Iniciando VozLocal en http://localhost:3000 ..."
(sleep 2 && open "http://localhost:3000" 2>/dev/null || xdg-open "http://localhost:3000" 2>/dev/null) &
NODE_ENV=production npx tsx server.ts
