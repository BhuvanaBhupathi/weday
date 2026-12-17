-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "CrewStatus" AS ENUM ('PENDING', 'ACCEPTED', 'BLOCKED');

-- CreateEnum
CREATE TYPE "BandMemberRole" AS ENUM ('ADMIN', 'MEMBER', 'VIEWER', 'CLIENT');

-- CreateEnum
CREATE TYPE "DiscussionType" AS ENUM ('DISCUSSION', 'QUESTION', 'CONCERN', 'BUG', 'SUGGESTION', 'CHANGE_REQUEST', 'IMPORTANT_NOTE', 'CRITICAL_ISSUE');

-- CreateEnum
CREATE TYPE "DiscussionStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "ConcernStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS', 'RESOLVED', 'VERIFIED', 'VERIFICATION_FAILED');

-- CreateEnum
CREATE TYPE "SuggestedEditStatus" AS ENUM ('PENDING', 'ACCEPTED', 'MODIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'TESTING', 'DONE', 'BLOCKED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TaskCategory" AS ENUM ('FRONTEND_DEVELOPMENT', 'BACKEND_DEVELOPMENT', 'API_INTEGRATION', 'DATABASE_DEVELOPMENT', 'AI_ML_DEVELOPMENT', 'TESTING', 'BUG_FIXING', 'SECURITY', 'DOCUMENTATION', 'DEPLOYMENT');

-- CreateEnum
CREATE TYPE "OAuthProvider" AS ENUM ('GITHUB', 'GOOGLE');

-- CreateEnum
CREATE TYPE "RiskSeverity" AS ENUM ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('DAILY', 'WEEKLY', 'PROJECT_ANALYSIS');

-- CreateEnum
CREATE TYPE "WeeklyPlanStatus" AS ENUM ('DRAFT', 'APPROVED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "OwnershipType" AS ENUM ('OWNER', 'EDITOR', 'SUGGEST', 'VIEW');

-- CreateEnum
CREATE TYPE "ChatChannelType" AS ENUM ('TEXT', 'VOICE');

-- CreateEnum
CREATE TYPE "PullRequestState" AS ENUM ('OPEN', 'CLOSED', 'MERGED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('MENTION', 'DM', 'DISCUSSION_REPLY', 'ASSIGNMENT', 'SUGGESTED_EDIT', 'PR_REVIEW_REQUEST', 'PR_UPDATE', 'PR_APPROVED', 'PR_MERGED', 'CONCERN_ASSIGNED', 'ARCHITECTURE_WARNING', 'PERMISSION_CHANGE', 'BAND_ANNOUNCEMENT', 'RISK_CRITICAL', 'TEST_FAILED', 'TASK_OVERDUE', 'ANALYSIS_COMPLETED', 'REPORT_READY', 'WEEKLY_PLAN_READY');

-- CreateEnum
CREATE TYPE "ActivityType" AS ENUM ('BAND_CREATED', 'BAND_JOINED', 'MEMBER_JOINED', 'MEMBER_LEFT', 'ROLE_CHANGED', 'PERMISSION_CHANGED', 'PRD_CREATED', 'PRD_UPDATED', 'PRD_VERSION_CREATED', 'STAGE_UPDATED', 'ARCHITECTURE_UPDATED', 'ARCHITECTURE_VERSION_CREATED', 'DISCUSSION_CREATED', 'DISCUSSION_REPLIED', 'CONCERN_CREATED', 'CONCERN_STATUS_CHANGED', 'SUGGESTED_EDIT_CREATED', 'SUGGESTED_EDIT_REVIEWED', 'COMMIT_PUSHED', 'BRANCH_CREATED', 'BRANCH_DELETED', 'PR_CREATED', 'PR_REVIEWED', 'PR_MERGED', 'PR_CLOSED', 'TASK_CREATED', 'TASK_ASSIGNED', 'TASK_COMPLETED');

-- CreateEnum
CREATE TYPE "AiJobStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "RelationshipType" AS ENUM ('REQUIREMENT_TO_ARCHITECTURE', 'ARCHITECTURE_TO_CODE', 'CODE_TO_DISCUSSION', 'DISCUSSION_TO_SUGGESTED_EDIT', 'SUGGESTED_EDIT_TO_COMMIT', 'COMMIT_TO_PR', 'PR_TO_MERGE', 'CONCERN_TO_COMMIT', 'TASK_TO_ARTIFACT', 'DERIVED_FROM', 'CAUSED_BY', 'IMPLEMENTS', 'AFFECTS', 'DISCUSSES', 'CHALLENGES', 'RESOLVED_BY', 'CHANGED_BY', 'VERIFIED_BY');

-- CreateEnum
CREATE TYPE "ArtifactType" AS ENUM ('PRD', 'PRD_VERSION', 'REQUIREMENT', 'STAGE_BOARD', 'ARCHITECTURE', 'ARCHITECTURE_VERSION', 'DISCUSSION', 'CONCERN', 'SUGGESTED_EDIT', 'COMMIT', 'PULL_REQUEST', 'TASK', 'DECISION', 'QUESTION', 'ASSUMPTION', 'CHANGE_REQUEST', 'MILESTONE', 'CLIENT_PUBLICATION');

-- CreateEnum
CREATE TYPE "RequirementStatus" AS ENUM ('DRAFT', 'REVIEW_REQUIRED', 'APPROVED', 'IMPLEMENTED', 'DEPRECATED');

-- CreateEnum
CREATE TYPE "ChangeState" AS ENUM ('NEW', 'MODIFIED', 'REMOVED', 'UNCHANGED', 'AT_RISK', 'BLOCKED');

-- CreateEnum
CREATE TYPE "DecisionStatus" AS ENUM ('PROPOSED', 'ACCEPTED', 'SUPERSEDED', 'REJECTED');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('UNANSWERED', 'ANSWERED', 'CONVERTED_TO_DECISION');

-- CreateEnum
CREATE TYPE "ChangeRequestSource" AS ENUM ('INTERNAL', 'CLIENT');

-- CreateEnum
CREATE TYPE "ChangeRequestStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'APPLIED');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'DELAYED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "github_id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "avatar_url" TEXT,
    "email" TEXT,
    "bio" TEXT,
    "github_token" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crew_relationships" (
    "id" TEXT NOT NULL,
    "requester_id" TEXT NOT NULL,
    "addressee_id" TEXT NOT NULL,
    "status" "CrewStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "crew_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bands" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon_url" TEXT,
    "join_code" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "band_memberships" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "role" "BandMemberRole" NOT NULL DEFAULT 'MEMBER',
    "signature_color" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "band_memberships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "git_repositories" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "github_repo_id" INTEGER NOT NULL,
    "owner" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "default_branch" TEXT NOT NULL DEFAULT 'main',
    "is_private" BOOLEAN NOT NULL DEFAULT true,
    "html_url" TEXT NOT NULL,
    "installation_id" INTEGER,
    "webhook_secret" TEXT,
    "synced_at" TIMESTAMP(3),
    "last_ai_analyzed_at" TIMESTAMP(3),
    "ai_analysis_status" TEXT DEFAULT 'IDLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "git_repositories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "git_branches" (
    "id" TEXT NOT NULL,
    "repo_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "is_protected" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "git_branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "git_commits" (
    "id" TEXT NOT NULL,
    "repo_id" TEXT NOT NULL,
    "sha" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "author_name" TEXT NOT NULL,
    "author_email" TEXT NOT NULL,
    "author_github_id" TEXT,
    "branch_name" TEXT,
    "parent_shas" TEXT[],
    "committed_at" TIMESTAMP(3) NOT NULL,
    "pushed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "git_commits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pull_requests" (
    "id" TEXT NOT NULL,
    "repo_id" TEXT NOT NULL,
    "github_pr_id" INTEGER NOT NULL,
    "github_pr_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "state" "PullRequestState" NOT NULL DEFAULT 'OPEN',
    "head_branch" TEXT NOT NULL,
    "base_branch" TEXT NOT NULL,
    "head_sha" TEXT NOT NULL,
    "author_id" TEXT,
    "is_draft" BOOLEAN NOT NULL DEFAULT false,
    "merged_at" TIMESTAMP(3),
    "closed_at" TIMESTAMP(3),
    "html_url" TEXT NOT NULL,
    "github_created_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pull_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prds" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT 'Product Requirements Document',
    "current_version_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prd_versions" (
    "id" TEXT NOT NULL,
    "prd_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "uploaded_file_url" TEXT,
    "change_summary" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "prd_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stages" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_boards" (
    "id" TEXT NOT NULL,
    "stage_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "tldraw_data" JSONB,
    "thumbnail_url" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stage_boards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_pages" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "parent_page_id" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "canvas_pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_nodes" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "width" DOUBLE PRECISION NOT NULL DEFAULT 280,
    "height" DOUBLE PRECISION NOT NULL DEFAULT 160,
    "rotation" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "zIndex" INTEGER NOT NULL DEFAULT 0,
    "data" JSONB NOT NULL DEFAULT '{}',
    "source_ref" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "canvas_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_edges" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "label" TEXT,
    "relation" TEXT,
    "data" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "canvas_edges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_drafts" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "page_id" TEXT NOT NULL,
    "viewport" JSONB,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "saved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "canvas_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "canvas_versions" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "parent_version_id" TEXT,
    "snapshot" JSONB NOT NULL,
    "change_summary" TEXT,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "git_branch" TEXT,
    "git_commit_sha" TEXT,

    CONSTRAINT "canvas_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "version_changes" (
    "id" TEXT NOT NULL,
    "version_id" TEXT NOT NULL,
    "change_type" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "target_label" TEXT NOT NULL,
    "detail" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "version_changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architectures" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "current_version_id" TEXT,
    "is_approved" BOOLEAN NOT NULL DEFAULT false,
    "approved_at" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "architectures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architecture_versions" (
    "id" TEXT NOT NULL,
    "architecture_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "change_summary" TEXT,
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "architecture_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architecture_nodes" (
    "id" TEXT NOT NULL,
    "architecture_version_id" TEXT NOT NULL,
    "node_id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'default',
    "description" TEXT,
    "technology" TEXT,
    "position_x" DOUBLE PRECISION NOT NULL,
    "position_y" DOUBLE PRECISION NOT NULL,
    "data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "architecture_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architecture_edges" (
    "id" TEXT NOT NULL,
    "architecture_version_id" TEXT NOT NULL,
    "edge_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "label" TEXT,
    "relationship_type" TEXT,
    "animated" BOOLEAN NOT NULL DEFAULT false,
    "data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "architecture_edges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "architecture_boards" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "view_mode" TEXT NOT NULL DEFAULT 'system_overview',
    "visible_node_ids" TEXT[],
    "visible_edge_ids" TEXT[],
    "layout_direction" TEXT NOT NULL DEFAULT 'TB',
    "zoom" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "position_x" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "position_y" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "filter_config" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "architecture_boards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discussions" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "repo_id" TEXT,
    "branch" TEXT,
    "commit_sha" TEXT,
    "file_path" TEXT,
    "start_line" INTEGER,
    "end_line" INTEGER,
    "code_fingerprint" TEXT,
    "code_context" TEXT,
    "anchor_confidence" DOUBLE PRECISION,
    "anchor_warning" BOOLEAN NOT NULL DEFAULT false,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" "DiscussionType" NOT NULL DEFAULT 'DISCUSSION',
    "status" "DiscussionStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "author_id" TEXT NOT NULL,
    "assignee_id" TEXT,
    "resolved_by_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discussions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discussion_replies" (
    "id" TEXT NOT NULL,
    "discussion_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discussion_replies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "concerns" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "discussion_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "ConcernStatus" NOT NULL DEFAULT 'OPEN',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "reporter_id" TEXT NOT NULL,
    "assignee_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "concerns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suggested_edits" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "discussion_id" TEXT,
    "file_path" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "commit_sha" TEXT,
    "start_line" INTEGER,
    "end_line" INTEGER,
    "original_code" TEXT NOT NULL,
    "suggested_code" TEXT NOT NULL,
    "reason" TEXT,
    "author_id" TEXT NOT NULL,
    "status" "SuggestedEditStatus" NOT NULL DEFAULT 'PENDING',
    "reviewed_by_id" TEXT,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "applied_commit" TEXT,
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "suggested_edits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "code_ownerships" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "is_directory" BOOLEAN NOT NULL DEFAULT false,
    "user_id" TEXT NOT NULL,
    "ownershipType" "OwnershipType" NOT NULL DEFAULT 'OWNER',
    "assigned_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "code_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "category" "TaskCategory" NOT NULL DEFAULT 'BACKEND_DEVELOPMENT',
    "estimated_effort" TEXT,
    "dependencies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_ai_recommended" BOOLEAN NOT NULL DEFAULT false,
    "recommended_assignee_id" TEXT,
    "approved_at" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "repo_ref" TEXT,
    "related_issue_number" INTEGER,
    "related_pr_number" INTEGER,
    "ai_recommendation" TEXT,
    "deadline" TIMESTAMP(3),
    "creator_id" TEXT NOT NULL,
    "assignee_id" TEXT,
    "related_artifact_type" "ArtifactType",
    "related_artifact_id" TEXT,
    "milestone_id" TEXT,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subtasks" (
    "id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "assignee_id" TEXT,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subtasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "requirements" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "prd_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
    "status" "RequirementStatus" NOT NULL DEFAULT 'DRAFT',
    "change_state" "ChangeState" NOT NULL DEFAULT 'NEW',
    "acceptance_criteria" JSONB,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "decisions" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "status" "DecisionStatus" NOT NULL DEFAULT 'PROPOSED',
    "decided_by_id" TEXT NOT NULL,
    "source_discussion_id" TEXT,
    "requirement_id" TEXT,
    "architecture_node_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "QuestionStatus" NOT NULL DEFAULT 'UNANSWERED',
    "author_id" TEXT NOT NULL,
    "resolved_decision_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assumptions" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "is_validated" BOOLEAN NOT NULL DEFAULT false,
    "author_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assumptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "change_requests" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "source" "ChangeRequestSource" NOT NULL DEFAULT 'INTERNAL',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ChangeRequestStatus" NOT NULL DEFAULT 'PENDING',
    "author_id" TEXT NOT NULL,
    "reviewed_by_id" TEXT,
    "review_notes" TEXT,
    "target_requirement_id" TEXT,
    "impact_summary" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "change_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestones" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "target_date" TIMESTAMP(3),
    "status" "MilestoneStatus" NOT NULL DEFAULT 'PLANNED',
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "milestones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_publications" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "public_slug" TEXT NOT NULL,
    "is_password_protected" BOOLEAN NOT NULL DEFAULT false,
    "password_hash" TEXT,
    "current_version_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_publication_versions" (
    "id" TEXT NOT NULL,
    "publication_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "snapshot_data" JSONB NOT NULL,
    "published_by_id" TEXT NOT NULL,
    "published_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "client_publication_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_channels" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "type" "ChatChannelType" NOT NULL DEFAULT 'TEXT',
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_channels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL,
    "channel_id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "thread_parent_id" TEXT,
    "edited_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "direct_messages" (
    "id" TEXT NOT NULL,
    "sender_id" TEXT NOT NULL,
    "receiver_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "read_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "direct_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "band_id" TEXT,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "payload" JSONB,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "ActivityType" NOT NULL,
    "payload" JSONB,
    "related_artifact_type" "ArtifactType",
    "related_artifact_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_relationships" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "from_type" "ArtifactType" NOT NULL,
    "from_id" TEXT NOT NULL,
    "to_type" "ArtifactType" NOT NULL,
    "to_id" TEXT NOT NULL,
    "relationship_type" "RelationshipType" NOT NULL,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_jobs" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" "AiJobStatus" NOT NULL DEFAULT 'PENDING',
    "input_payload" JSONB NOT NULL,
    "output_payload" JSONB,
    "error_message" TEXT,
    "bull_job_id" TEXT,
    "requested_by_id" TEXT NOT NULL,
    "band_id" TEXT,
    "prd_id" TEXT,
    "architecture_id" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL,
    "delivery_id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "action" TEXT,
    "repo_full_name" TEXT,
    "processed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connected_accounts" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "provider" "OAuthProvider" NOT NULL,
    "provider_user_id" TEXT NOT NULL,
    "username" TEXT,
    "email" TEXT,
    "access_token_enc" TEXT,
    "refresh_token_enc" TEXT,
    "scope" TEXT,
    "expires_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "connected_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "repository_permissions" (
    "id" TEXT NOT NULL,
    "repo_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "can_read" BOOLEAN NOT NULL DEFAULT true,
    "can_analyze" BOOLEAN NOT NULL DEFAULT true,
    "can_manage" BOOLEAN NOT NULL DEFAULT false,
    "granted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "repository_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "git_issues" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "repo_id" TEXT NOT NULL,
    "github_issue_id" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "state" TEXT NOT NULL DEFAULT 'open',
    "labels" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "author_login" TEXT,
    "assignee_login" TEXT,
    "html_url" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "git_issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "code_analyses" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "repo_id" TEXT,
    "repo_full_name" TEXT NOT NULL,
    "branch" TEXT NOT NULL DEFAULT 'main',
    "project_overview" TEXT NOT NULL,
    "tech_stack" JSONB NOT NULL,
    "architecture_summary" TEXT NOT NULL,
    "module_classification" JSONB NOT NULL,
    "code_quality_notes" JSONB NOT NULL,
    "potential_bugs" JSONB NOT NULL,
    "missing_components" JSONB NOT NULL,
    "technical_debt" JSONB NOT NULL,
    "testing_status" JSONB NOT NULL,
    "recommendations" JSONB NOT NULL,
    "metrics" JSONB NOT NULL,
    "inspected_files" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "total_repo_files" INTEGER NOT NULL DEFAULT 0,
    "used_llm" BOOLEAN NOT NULL DEFAULT false,
    "created_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "code_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_runs" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "repo_id" TEXT,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "workflow_name" TEXT NOT NULL,
    "branch" TEXT NOT NULL DEFAULT 'main',
    "commit_sha" TEXT,
    "build_status" TEXT NOT NULL DEFAULT 'completed',
    "framework" TEXT NOT NULL DEFAULT 'unknown',
    "total_tests" INTEGER NOT NULL DEFAULT 0,
    "passed_tests" INTEGER NOT NULL DEFAULT 0,
    "failed_tests" INTEGER NOT NULL DEFAULT 0,
    "skipped_tests" INTEGER NOT NULL DEFAULT 0,
    "pass_rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "coverage_percent" DOUBLE PRECISION,
    "failure_analysis" TEXT,
    "affected_modules" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "html_url" TEXT,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_cases" (
    "id" TEXT NOT NULL,
    "test_run_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "suite" TEXT,
    "file_path" TEXT,
    "status" TEXT NOT NULL,
    "duration_ms" INTEGER,
    "error_message" TEXT,
    "stack_trace" TEXT,
    "ai_explanation" TEXT,
    "suggested_steps" JSONB,

    CONSTRAINT "test_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "risk_assessments" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "repo_id" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "severity" "RiskSeverity" NOT NULL DEFAULT 'MEDIUM',
    "affected_component" TEXT NOT NULL,
    "evidence" TEXT NOT NULL,
    "is_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "potential_impact" TEXT NOT NULL,
    "recommended_solution" TEXT NOT NULL,
    "related_task_id" TEXT,
    "related_issue_number" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "risk_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "type" "ReportType" NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "content" JSONB NOT NULL,
    "data_sources" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "shared_with" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_by_id" TEXT,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_plans" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "week_start" TIMESTAMP(3) NOT NULL,
    "week_end" TIMESTAMP(3) NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "priority_tasks" JSONB NOT NULL,
    "recommended_owners" JSONB NOT NULL,
    "critical_bug_fixes" JSONB NOT NULL,
    "testing_requirements" JSONB NOT NULL,
    "technical_improvements" JSONB NOT NULL,
    "dependencies" JSONB NOT NULL,
    "status" "WeeklyPlanStatus" NOT NULL DEFAULT 'DRAFT',
    "approved_by_id" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "weekly_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agent_executions" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "agent_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "input_summary" TEXT NOT NULL,
    "output_summary" TEXT,
    "duration_ms" INTEGER NOT NULL DEFAULT 0,
    "used_llm" BOOLEAN NOT NULL DEFAULT false,
    "error_message" TEXT,
    "triggered_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agent_executions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "band_id" TEXT,
    "action" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "resource_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_schedules" (
    "id" TEXT NOT NULL,
    "band_id" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "daily_enabled" BOOLEAN NOT NULL DEFAULT false,
    "weekly_enabled" BOOLEAN NOT NULL DEFAULT true,
    "plan_enabled" BOOLEAN NOT NULL DEFAULT true,
    "daily_hour" INTEGER NOT NULL DEFAULT 9,
    "weekly_day" INTEGER NOT NULL DEFAULT 5,
    "weekly_hour" INTEGER NOT NULL DEFAULT 16,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "last_daily_run_at" TIMESTAMP(3),
    "last_weekly_run_at" TIMESTAMP(3),
    "last_plan_run_at" TIMESTAMP(3),
    "last_error" TEXT,
    "updated_by_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_PRCommits" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_PRCommits_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_github_id_key" ON "users"("github_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "crew_relationships_requester_id_idx" ON "crew_relationships"("requester_id");

-- CreateIndex
CREATE INDEX "crew_relationships_addressee_id_idx" ON "crew_relationships"("addressee_id");

-- CreateIndex
CREATE UNIQUE INDEX "crew_relationships_requester_id_addressee_id_key" ON "crew_relationships"("requester_id", "addressee_id");

-- CreateIndex
CREATE UNIQUE INDEX "bands_slug_key" ON "bands"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "bands_join_code_key" ON "bands"("join_code");

-- CreateIndex
CREATE INDEX "band_memberships_band_id_idx" ON "band_memberships"("band_id");

-- CreateIndex
CREATE INDEX "band_memberships_user_id_idx" ON "band_memberships"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "band_memberships_user_id_band_id_key" ON "band_memberships"("user_id", "band_id");

-- CreateIndex
CREATE UNIQUE INDEX "git_repositories_band_id_key" ON "git_repositories"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "git_repositories_github_repo_id_key" ON "git_repositories"("github_repo_id");

-- CreateIndex
CREATE INDEX "git_branches_repo_id_idx" ON "git_branches"("repo_id");

-- CreateIndex
CREATE UNIQUE INDEX "git_branches_repo_id_name_key" ON "git_branches"("repo_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "git_commits_sha_key" ON "git_commits"("sha");

-- CreateIndex
CREATE INDEX "git_commits_repo_id_idx" ON "git_commits"("repo_id");

-- CreateIndex
CREATE INDEX "git_commits_sha_idx" ON "git_commits"("sha");

-- CreateIndex
CREATE INDEX "pull_requests_repo_id_idx" ON "pull_requests"("repo_id");

-- CreateIndex
CREATE UNIQUE INDEX "pull_requests_repo_id_github_pr_id_key" ON "pull_requests"("repo_id", "github_pr_id");

-- CreateIndex
CREATE UNIQUE INDEX "prds_band_id_key" ON "prds"("band_id");

-- CreateIndex
CREATE INDEX "prd_versions_prd_id_idx" ON "prd_versions"("prd_id");

-- CreateIndex
CREATE UNIQUE INDEX "prd_versions_prd_id_version_number_key" ON "prd_versions"("prd_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "stages_band_id_key" ON "stages"("band_id");

-- CreateIndex
CREATE INDEX "stage_boards_stage_id_idx" ON "stage_boards"("stage_id");

-- CreateIndex
CREATE UNIQUE INDEX "stage_boards_stage_id_slug_key" ON "stage_boards"("stage_id", "slug");

-- CreateIndex
CREATE INDEX "canvas_pages_band_id_idx" ON "canvas_pages"("band_id");

-- CreateIndex
CREATE INDEX "canvas_pages_parent_page_id_idx" ON "canvas_pages"("parent_page_id");

-- CreateIndex
CREATE UNIQUE INDEX "canvas_pages_band_id_slug_key" ON "canvas_pages"("band_id", "slug");

-- CreateIndex
CREATE INDEX "canvas_nodes_page_id_idx" ON "canvas_nodes"("page_id");

-- CreateIndex
CREATE INDEX "canvas_nodes_band_id_idx" ON "canvas_nodes"("band_id");

-- CreateIndex
CREATE INDEX "canvas_edges_page_id_idx" ON "canvas_edges"("page_id");

-- CreateIndex
CREATE INDEX "canvas_edges_band_id_idx" ON "canvas_edges"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "canvas_drafts_page_id_key" ON "canvas_drafts"("page_id");

-- CreateIndex
CREATE INDEX "canvas_drafts_band_id_idx" ON "canvas_drafts"("band_id");

-- CreateIndex
CREATE INDEX "canvas_versions_band_id_created_at_idx" ON "canvas_versions"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "canvas_versions_parent_version_id_idx" ON "canvas_versions"("parent_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "canvas_versions_band_id_version_number_key" ON "canvas_versions"("band_id", "version_number");

-- CreateIndex
CREATE INDEX "version_changes_version_id_idx" ON "version_changes"("version_id");

-- CreateIndex
CREATE UNIQUE INDEX "architectures_band_id_key" ON "architectures"("band_id");

-- CreateIndex
CREATE INDEX "architecture_versions_architecture_id_idx" ON "architecture_versions"("architecture_id");

-- CreateIndex
CREATE UNIQUE INDEX "architecture_versions_architecture_id_version_number_key" ON "architecture_versions"("architecture_id", "version_number");

-- CreateIndex
CREATE INDEX "architecture_nodes_architecture_version_id_idx" ON "architecture_nodes"("architecture_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "architecture_nodes_architecture_version_id_node_id_key" ON "architecture_nodes"("architecture_version_id", "node_id");

-- CreateIndex
CREATE INDEX "architecture_edges_architecture_version_id_idx" ON "architecture_edges"("architecture_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "architecture_edges_architecture_version_id_edge_id_key" ON "architecture_edges"("architecture_version_id", "edge_id");

-- CreateIndex
CREATE INDEX "architecture_boards_band_id_idx" ON "architecture_boards"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "architecture_boards_band_id_slug_key" ON "architecture_boards"("band_id", "slug");

-- CreateIndex
CREATE INDEX "discussions_band_id_idx" ON "discussions"("band_id");

-- CreateIndex
CREATE INDEX "discussions_repo_id_idx" ON "discussions"("repo_id");

-- CreateIndex
CREATE INDEX "discussions_author_id_idx" ON "discussions"("author_id");

-- CreateIndex
CREATE INDEX "discussion_replies_discussion_id_idx" ON "discussion_replies"("discussion_id");

-- CreateIndex
CREATE INDEX "concerns_band_id_idx" ON "concerns"("band_id");

-- CreateIndex
CREATE INDEX "concerns_assignee_id_idx" ON "concerns"("assignee_id");

-- CreateIndex
CREATE INDEX "suggested_edits_band_id_idx" ON "suggested_edits"("band_id");

-- CreateIndex
CREATE INDEX "suggested_edits_author_id_idx" ON "suggested_edits"("author_id");

-- CreateIndex
CREATE INDEX "code_ownerships_band_id_idx" ON "code_ownerships"("band_id");

-- CreateIndex
CREATE INDEX "code_ownerships_user_id_idx" ON "code_ownerships"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "code_ownerships_band_id_path_user_id_key" ON "code_ownerships"("band_id", "path", "user_id");

-- CreateIndex
CREATE INDEX "tasks_band_id_idx" ON "tasks"("band_id");

-- CreateIndex
CREATE INDEX "tasks_assignee_id_idx" ON "tasks"("assignee_id");

-- CreateIndex
CREATE INDEX "tasks_milestone_id_idx" ON "tasks"("milestone_id");

-- CreateIndex
CREATE INDEX "subtasks_task_id_idx" ON "subtasks"("task_id");

-- CreateIndex
CREATE INDEX "requirements_band_id_idx" ON "requirements"("band_id");

-- CreateIndex
CREATE INDEX "requirements_prd_id_idx" ON "requirements"("prd_id");

-- CreateIndex
CREATE UNIQUE INDEX "requirements_band_id_identifier_key" ON "requirements"("band_id", "identifier");

-- CreateIndex
CREATE INDEX "decisions_band_id_idx" ON "decisions"("band_id");

-- CreateIndex
CREATE INDEX "decisions_requirement_id_idx" ON "decisions"("requirement_id");

-- CreateIndex
CREATE UNIQUE INDEX "decisions_band_id_identifier_key" ON "decisions"("band_id", "identifier");

-- CreateIndex
CREATE INDEX "questions_band_id_idx" ON "questions"("band_id");

-- CreateIndex
CREATE INDEX "assumptions_band_id_idx" ON "assumptions"("band_id");

-- CreateIndex
CREATE INDEX "change_requests_band_id_idx" ON "change_requests"("band_id");

-- CreateIndex
CREATE INDEX "change_requests_target_requirement_id_idx" ON "change_requests"("target_requirement_id");

-- CreateIndex
CREATE UNIQUE INDEX "change_requests_band_id_identifier_key" ON "change_requests"("band_id", "identifier");

-- CreateIndex
CREATE INDEX "milestones_band_id_idx" ON "milestones"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "client_publications_band_id_key" ON "client_publications"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "client_publications_public_slug_key" ON "client_publications"("public_slug");

-- CreateIndex
CREATE INDEX "client_publication_versions_publication_id_idx" ON "client_publication_versions"("publication_id");

-- CreateIndex
CREATE UNIQUE INDEX "client_publication_versions_publication_id_version_number_key" ON "client_publication_versions"("publication_id", "version_number");

-- CreateIndex
CREATE INDEX "chat_channels_band_id_idx" ON "chat_channels"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "chat_channels_band_id_slug_key" ON "chat_channels"("band_id", "slug");

-- CreateIndex
CREATE INDEX "chat_messages_channel_id_idx" ON "chat_messages"("channel_id");

-- CreateIndex
CREATE INDEX "chat_messages_author_id_idx" ON "chat_messages"("author_id");

-- CreateIndex
CREATE INDEX "direct_messages_sender_id_receiver_id_idx" ON "direct_messages"("sender_id", "receiver_id");

-- CreateIndex
CREATE INDEX "direct_messages_receiver_id_idx" ON "direct_messages"("receiver_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_read_at_idx" ON "notifications"("user_id", "read_at");

-- CreateIndex
CREATE INDEX "activities_band_id_idx" ON "activities"("band_id");

-- CreateIndex
CREATE INDEX "activities_user_id_idx" ON "activities"("user_id");

-- CreateIndex
CREATE INDEX "activities_band_id_created_at_idx" ON "activities"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "project_relationships_band_id_idx" ON "project_relationships"("band_id");

-- CreateIndex
CREATE INDEX "project_relationships_from_type_from_id_idx" ON "project_relationships"("from_type", "from_id");

-- CreateIndex
CREATE INDEX "project_relationships_to_type_to_id_idx" ON "project_relationships"("to_type", "to_id");

-- CreateIndex
CREATE INDEX "ai_jobs_band_id_idx" ON "ai_jobs"("band_id");

-- CreateIndex
CREATE INDEX "ai_jobs_requested_by_id_idx" ON "ai_jobs"("requested_by_id");

-- CreateIndex
CREATE INDEX "ai_jobs_status_idx" ON "ai_jobs"("status");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_delivery_id_key" ON "webhook_events"("delivery_id");

-- CreateIndex
CREATE INDEX "webhook_events_delivery_id_idx" ON "webhook_events"("delivery_id");

-- CreateIndex
CREATE INDEX "connected_accounts_user_id_idx" ON "connected_accounts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "connected_accounts_user_id_provider_key" ON "connected_accounts"("user_id", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "connected_accounts_provider_provider_user_id_key" ON "connected_accounts"("provider", "provider_user_id");

-- CreateIndex
CREATE INDEX "repository_permissions_user_id_idx" ON "repository_permissions"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "repository_permissions_repo_id_user_id_key" ON "repository_permissions"("repo_id", "user_id");

-- CreateIndex
CREATE INDEX "git_issues_band_id_idx" ON "git_issues"("band_id");

-- CreateIndex
CREATE UNIQUE INDEX "git_issues_repo_id_number_key" ON "git_issues"("repo_id", "number");

-- CreateIndex
CREATE INDEX "code_analyses_band_id_created_at_idx" ON "code_analyses"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "test_runs_band_id_executed_at_idx" ON "test_runs"("band_id", "executed_at" DESC);

-- CreateIndex
CREATE INDEX "test_cases_test_run_id_idx" ON "test_cases"("test_run_id");

-- CreateIndex
CREATE INDEX "risk_assessments_band_id_severity_idx" ON "risk_assessments"("band_id", "severity");

-- CreateIndex
CREATE INDEX "reports_band_id_generated_at_idx" ON "reports"("band_id", "generated_at" DESC);

-- CreateIndex
CREATE INDEX "weekly_plans_band_id_created_at_idx" ON "weekly_plans"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "agent_executions_band_id_created_at_idx" ON "agent_executions"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_band_id_created_at_idx" ON "audit_logs"("band_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_idx" ON "audit_logs"("actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "report_schedules_band_id_key" ON "report_schedules"("band_id");

-- CreateIndex
CREATE INDEX "_PRCommits_B_index" ON "_PRCommits"("B");

-- AddForeignKey
ALTER TABLE "crew_relationships" ADD CONSTRAINT "crew_relationships_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crew_relationships" ADD CONSTRAINT "crew_relationships_addressee_id_fkey" FOREIGN KEY ("addressee_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bands" ADD CONSTRAINT "bands_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "band_memberships" ADD CONSTRAINT "band_memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "band_memberships" ADD CONSTRAINT "band_memberships_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "git_repositories" ADD CONSTRAINT "git_repositories_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "git_branches" ADD CONSTRAINT "git_branches_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "git_commits" ADD CONSTRAINT "git_commits_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pull_requests" ADD CONSTRAINT "pull_requests_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pull_requests" ADD CONSTRAINT "pull_requests_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prds" ADD CONSTRAINT "prds_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prd_versions" ADD CONSTRAINT "prd_versions_prd_id_fkey" FOREIGN KEY ("prd_id") REFERENCES "prds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prd_versions" ADD CONSTRAINT "prd_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stages" ADD CONSTRAINT "stages_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_boards" ADD CONSTRAINT "stage_boards_stage_id_fkey" FOREIGN KEY ("stage_id") REFERENCES "stages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_pages" ADD CONSTRAINT "canvas_pages_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_pages" ADD CONSTRAINT "canvas_pages_parent_page_id_fkey" FOREIGN KEY ("parent_page_id") REFERENCES "canvas_pages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_nodes" ADD CONSTRAINT "canvas_nodes_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_nodes" ADD CONSTRAINT "canvas_nodes_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "canvas_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_edges" ADD CONSTRAINT "canvas_edges_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_edges" ADD CONSTRAINT "canvas_edges_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "canvas_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_drafts" ADD CONSTRAINT "canvas_drafts_page_id_fkey" FOREIGN KEY ("page_id") REFERENCES "canvas_pages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_versions" ADD CONSTRAINT "canvas_versions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_versions" ADD CONSTRAINT "canvas_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "canvas_versions" ADD CONSTRAINT "canvas_versions_parent_version_id_fkey" FOREIGN KEY ("parent_version_id") REFERENCES "canvas_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "version_changes" ADD CONSTRAINT "version_changes_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "canvas_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architectures" ADD CONSTRAINT "architectures_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_versions" ADD CONSTRAINT "architecture_versions_architecture_id_fkey" FOREIGN KEY ("architecture_id") REFERENCES "architectures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_versions" ADD CONSTRAINT "architecture_versions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_nodes" ADD CONSTRAINT "architecture_nodes_architecture_version_id_fkey" FOREIGN KEY ("architecture_version_id") REFERENCES "architecture_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_edges" ADD CONSTRAINT "architecture_edges_architecture_version_id_fkey" FOREIGN KEY ("architecture_version_id") REFERENCES "architecture_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "architecture_boards" ADD CONSTRAINT "architecture_boards_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussions" ADD CONSTRAINT "discussions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussion_replies" ADD CONSTRAINT "discussion_replies_discussion_id_fkey" FOREIGN KEY ("discussion_id") REFERENCES "discussions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discussion_replies" ADD CONSTRAINT "discussion_replies_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concerns" ADD CONSTRAINT "concerns_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concerns" ADD CONSTRAINT "concerns_discussion_id_fkey" FOREIGN KEY ("discussion_id") REFERENCES "discussions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concerns" ADD CONSTRAINT "concerns_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "concerns" ADD CONSTRAINT "concerns_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suggested_edits" ADD CONSTRAINT "suggested_edits_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suggested_edits" ADD CONSTRAINT "suggested_edits_discussion_id_fkey" FOREIGN KEY ("discussion_id") REFERENCES "discussions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suggested_edits" ADD CONSTRAINT "suggested_edits_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_ownerships" ADD CONSTRAINT "code_ownerships_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_ownerships" ADD CONSTRAINT "code_ownerships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_creator_id_fkey" FOREIGN KEY ("creator_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subtasks" ADD CONSTRAINT "subtasks_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subtasks" ADD CONSTRAINT "subtasks_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_prd_id_fkey" FOREIGN KEY ("prd_id") REFERENCES "prds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requirements" ADD CONSTRAINT "requirements_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_source_discussion_id_fkey" FOREIGN KEY ("source_discussion_id") REFERENCES "discussions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_requirement_id_fkey" FOREIGN KEY ("requirement_id") REFERENCES "requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assumptions" ADD CONSTRAINT "assumptions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assumptions" ADD CONSTRAINT "assumptions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_requests" ADD CONSTRAINT "change_requests_target_requirement_id_fkey" FOREIGN KEY ("target_requirement_id") REFERENCES "requirements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_publications" ADD CONSTRAINT "client_publications_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_publication_versions" ADD CONSTRAINT "client_publication_versions_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "client_publications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_publication_versions" ADD CONSTRAINT "client_publication_versions_published_by_id_fkey" FOREIGN KEY ("published_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_channels" ADD CONSTRAINT "chat_channels_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_channel_id_fkey" FOREIGN KEY ("channel_id") REFERENCES "chat_channels"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_thread_parent_id_fkey" FOREIGN KEY ("thread_parent_id") REFERENCES "chat_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "direct_messages" ADD CONSTRAINT "direct_messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "direct_messages" ADD CONSTRAINT "direct_messages_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_prd_id_fkey" FOREIGN KEY ("prd_id") REFERENCES "prds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_jobs" ADD CONSTRAINT "ai_jobs_architecture_id_fkey" FOREIGN KEY ("architecture_id") REFERENCES "architectures"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connected_accounts" ADD CONSTRAINT "connected_accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_permissions" ADD CONSTRAINT "repository_permissions_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_permissions" ADD CONSTRAINT "repository_permissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "git_issues" ADD CONSTRAINT "git_issues_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "git_issues" ADD CONSTRAINT "git_issues_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_analyses" ADD CONSTRAINT "code_analyses_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "code_analyses" ADD CONSTRAINT "code_analyses_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_runs" ADD CONSTRAINT "test_runs_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_runs" ADD CONSTRAINT "test_runs_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_cases" ADD CONSTRAINT "test_cases_test_run_id_fkey" FOREIGN KEY ("test_run_id") REFERENCES "test_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_assessments" ADD CONSTRAINT "risk_assessments_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "risk_assessments" ADD CONSTRAINT "risk_assessments_repo_id_fkey" FOREIGN KEY ("repo_id") REFERENCES "git_repositories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_plans" ADD CONSTRAINT "weekly_plans_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agent_executions" ADD CONSTRAINT "agent_executions_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_schedules" ADD CONSTRAINT "report_schedules_band_id_fkey" FOREIGN KEY ("band_id") REFERENCES "bands"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PRCommits" ADD CONSTRAINT "_PRCommits_A_fkey" FOREIGN KEY ("A") REFERENCES "git_commits"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PRCommits" ADD CONSTRAINT "_PRCommits_B_fkey" FOREIGN KEY ("B") REFERENCES "pull_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

