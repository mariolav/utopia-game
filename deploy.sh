#!/usr/bin/env sh
set -e

/Volume1/public/docker/utopia/redeploy.sh
echo "Ready to push from Windows PC: cd //192.168.1.12/public/docker/utopia && git add -A && git commit -m \"Utopia update\" && git push"
