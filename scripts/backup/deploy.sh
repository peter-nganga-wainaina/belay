#!/usr/bin/env bash
# Deploys the backup stack (aws.yml) with your own AWS credentials, then gives GitHub the
# stack's outputs as Actions variables. Run it for the first deploy and for any change to an IAM
# resource; other template changes are deployed by .github/workflows/infra.yml after a push to
# main. Extra arguments go to `aws cloudformation deploy`, for example:
#   scripts/backup/deploy.sh --parameter-overrides CreateGitHubIdentityProvider=false
set -euo pipefail

STACK=belay-backup
here=$(cd "$(dirname "$0")" && pwd)
repository=$(gh repo view --json nameWithOwner --jq .nameWithOwner)
# The name AWS must trust: GitHub uses repo:owner@id/name@id when the repository has immutable
# subjects turned on, and repo:owner/name otherwise.
subject=$(gh api "repos/$repository/actions/oidc/customization/sub" --jq '.sub_claim_prefix // empty')
subject=${subject:-repo:$repository}
region=$(aws configure get region || true)
region=${AWS_REGION:-${region:?Set AWS_REGION or a default region with aws configure}}

echo "Deploying $STACK to $region for $subject"
aws cloudformation deploy \
  --region "$region" \
  --stack-name "$STACK" \
  --template-file "$here/aws.yml" \
  --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset \
  --parameter-overrides "GitHubSubjectPrefix=$subject" \
  "$@"

output() {
  aws cloudformation describe-stacks --region "$region" --stack-name "$STACK" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}
gh variable set BACKUP_BUCKET --body "$(output BucketName)"
gh variable set BACKUP_ROLE_ARN --body "$(output RoleArn)"
gh variable set BACKUP_DEPLOY_ROLE_ARN --body "$(output DeployRoleArn)"
gh variable set BACKUP_REGION --body "$region"
echo "Done. GitHub variables set from the stack's outputs."
