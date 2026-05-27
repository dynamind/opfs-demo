#!/usr/bin/env bash
#!/bin/zsh
USER=dynamind
HOST=87.253.157.190

pnpm build
scp -r ./dist/* $USER@$HOST:/home/$USER/docker/playground/opfs/
