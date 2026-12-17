# Prepares a fresh Base44 sandbox for the Docker development environment.
# Only needed inside the Base44 sandbox, where the host starts without swap and the
# Meteor build needs more memory than the container is given. Not for production.
set -eu

required_gb=8
mem_gb=$(awk '/MemTotal/ {printf "%.0f", $2 / 1024 / 1024}' /proc/meminfo)
swap_gb=$(awk '/SwapTotal/ {printf "%.0f", $2 / 1024 / 1024}' /proc/meminfo)

echo "memory: ${mem_gb} GB RAM, ${swap_gb} GB swap"

if [ "$swap_gb" -ge "$required_gb" ]; then
  echo "swap is already large enough"
  exit 0
fi

if [ -e /swapfile ]; then
  echo "/swapfile exists but is not active; enabling it"
else
  echo "creating a ${required_gb} GB swapfile (the build needs it: the sandbox has ${mem_gb} GB RAM)"
  dd if=/dev/zero of=/swapfile bs=1M count=$((required_gb * 1024)) status=none
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
fi

swapon /swapfile
echo "swap enabled:"
free -h | sed -n '1,3p'
