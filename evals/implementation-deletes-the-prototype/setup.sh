#!/usr/bin/env bash
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/../_project/scaffold.sh"
project
prototype_local
prototype_tooling
prototype_remove_command
item14_ready_to_implement
