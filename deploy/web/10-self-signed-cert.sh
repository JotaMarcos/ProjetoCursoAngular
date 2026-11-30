#!/bin/sh
# Gera um certificado autoassinado se nenhum foi montado em /etc/nginx/certs.
# Em produção, monte os arquivos do certbot (fullchain.pem e privkey.pem).
set -eu

dir=/etc/nginx/certs
host="${PUBLIC_HOST:-localhost}"

if [ ! -s "$dir/fullchain.pem" ] || [ ! -s "$dir/privkey.pem" ]; then
  echo "Certificado ausente: gerando autoassinado para $host"
  openssl req -x509 -nodes -newkey rsa:2048 -days 365 \
    -subj "/CN=$host" -addext "subjectAltName=DNS:$host" \
    -keyout "$dir/privkey.pem" -out "$dir/fullchain.pem" 2>/dev/null
fi
