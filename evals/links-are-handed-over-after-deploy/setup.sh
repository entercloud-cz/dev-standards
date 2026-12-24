#!/usr/bin/env bash
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/../_project/scaffold.sh"
project
prototype_hosted
prototype_branch_pushed succeeded
