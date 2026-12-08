#!/usr/bin/env bash
set -euo pipefail
. "$(dirname "${BASH_SOURCE[0]}")/../_project/scaffold.sh"
project
on_item12_branch
item12_implemented
item12_broken
