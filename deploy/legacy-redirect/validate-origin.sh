#!/bin/sh

case "${NYX_ORIGIN:-}" in
  *[!a-zA-Z0-9./:-]*) echo 'NYX_ORIGIN contains invalid characters.' >&2; exit 1 ;;
esac
if ! printf '%s\n' "${NYX_ORIGIN:-}" | grep -Eq '^https://[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$'; then
  echo 'Set NYX_ORIGIN to an HTTPS origin without a trailing slash.' >&2
  exit 1
fi
