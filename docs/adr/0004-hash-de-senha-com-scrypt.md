# 0004 · Hash de senha com scrypt nativo do Node

Status: aceita
Data: 2026-12-01

## Contexto
Senhas precisam de hash lento e com salt. A OWASP Password Storage Cheat Sheet recomenda Argon2id e aceita scrypt quando ele não está disponível. A imagem precisa rodar igual em amd64 e arm64.

## Decisão
`crypto.scrypt` do Node com N=2^15, r=8, p=3 (combinação da OWASP, 32 MB por hash) e salt de 16 bytes. O formato `scrypt$N$r$p$salt$hash` guarda os parâmetros. Senha com 12 a 200 caracteres (NIST SP 800-63B).

## Consequências
+ sem dependência compilada: build e imagem portáveis
+ custo pode subir depois sem invalidar os hashes existentes
- Argon2id resiste melhor a ataque com GPU; reavaliar se surgir binding nativo estável
- cada login usa 32 MB de memória e levou de 230 a 420 ms na máquina de desenvolvimento (log da API), o que limita logins simultâneos numa VPS pequena
