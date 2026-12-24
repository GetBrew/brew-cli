export const INPUT_KEYS: Readonly<Record<string, readonly string[]>> = {
  "DELETE /v1/api-keys/{keyId}": [
    "keyId"
  ],
  "DELETE /v1/audiences/{audienceId}": [
    "audienceId"
  ],
  "DELETE /v1/automations/{automationId}": [
    "automationId"
  ],
  "DELETE /v1/automations/triggers/{triggerEventId}": [
    "triggerEventId"
  ],
  "DELETE /v1/brand/images/{assetId}": [
    "assetId"
  ],
  "DELETE /v1/canvas/sessions/{sessionId}": [
    "sessionId"
  ],
  "DELETE /v1/contacts/{email}": [
    "email"
  ],
  "DELETE /v1/domains/{domainId}": [
    "domainId"
  ],
  "DELETE /v1/domains/{domainId}/unsubscribes/{email}": [
    "domainId",
    "email"
  ],
  "DELETE /v1/email-groups/{groupId}": [
    "groupId"
  ],
  "DELETE /v1/emails/{emailId}": [
    "emailId"
  ],
  "DELETE /v1/fields/{fieldName}": [
    "fieldName"
  ],
  "DELETE /v1/objects/{objectType}/{recordId}": [
    "objectType",
    "recordId"
  ],
  "DELETE /v1/relationships": [
    "fromId",
    "fromType",
    "relationship",
    "toId",
    "toType"
  ],
  "DELETE /v1/webhooks/{webhookId}": [
    "webhookId"
  ],
  "GET /v1/analytics/automations": [
    "automationId",
    "from",
    "limit",
    "to"
  ],
  "GET /v1/analytics/events": [
    "audienceId",
    "automationId",
    "automationRunId",
    "bucket",
    "cursor",
    "domain",
    "emailId",
    "eventType",
    "from",
    "groupBy",
    "includeMachineClicks",
    "includeMachineOpens",
    "limit",
    "messageClass",
    "recipient",
    "sendId",
    "source",
    "timeZone",
    "to",
    "triggerEventId"
  ],
  "GET /v1/analytics/overview": [
    "audienceId",
    "automationId",
    "domain",
    "emailId",
    "from",
    "recipient",
    "source",
    "to",
    "triggerEventId"
  ],
  "GET /v1/api-keys": [
    "cursor",
    "limit"
  ],
  "GET /v1/audiences": [
    "cursor",
    "limit",
    "search"
  ],
  "GET /v1/audiences/{audienceId}": [
    "audienceId",
    "include"
  ],
  "GET /v1/automations": [
    "cursor",
    "limit",
    "search"
  ],
  "GET /v1/automations/{automationId}": [
    "automationId",
    "include"
  ],
  "GET /v1/automations/audience-runs": [
    "automationId",
    "cursor",
    "limit",
    "status"
  ],
  "GET /v1/automations/audience-runs/{audienceRunId}": [
    "audienceRunId"
  ],
  "GET /v1/automations/runs": [
    "automationId",
    "cursor",
    "from",
    "limit",
    "mode",
    "recipientEmail",
    "status",
    "to",
    "triggerEventId",
    "triggerInstanceId"
  ],
  "GET /v1/automations/runs/{automationRunId}": [
    "automationRunId",
    "include"
  ],
  "GET /v1/automations/trigger-instances": [
    "cursor",
    "limit",
    "triggerEventId"
  ],
  "GET /v1/automations/trigger-instances/{triggerInstanceId}": [
    "triggerInstanceId"
  ],
  "GET /v1/automations/triggers": [
    "cursor",
    "limit"
  ],
  "GET /v1/automations/triggers/{triggerEventId}": [
    "include",
    "triggerEventId"
  ],
  "GET /v1/automations/triggers/{triggerEventId}/contract": [
    "format",
    "triggerEventId"
  ],
  "GET /v1/automations/triggers/{triggerEventId}/readiness": [
    "triggerEventId"
  ],
  "GET /v1/brand": [
    "include"
  ],
  "GET /v1/brand/images": [
    "cursor",
    "kind",
    "limit",
    "q",
    "sort"
  ],
  "GET /v1/brands": [
    "cursor",
    "limit",
    "status"
  ],
  "GET /v1/brands/{brandId}": [
    "brandId"
  ],
  "GET /v1/chats": [
    "cursor",
    "limit"
  ],
  "GET /v1/chats/{chatId}": [
    "chatId"
  ],
  "GET /v1/contacts": [
    "audienceId",
    "cursor",
    "limit",
    "order",
    "search",
    "sort"
  ],
  "GET /v1/contacts/{email}": [
    "email",
    "include"
  ],
  "GET /v1/contacts/{email}/timeline": [
    "email",
    "engagement",
    "eventKinds",
    "from",
    "includeRecencyFor",
    "limit",
    "to"
  ],
  "GET /v1/domains": [
    "cursor",
    "limit",
    "sendableOnly",
    "sendingPurpose"
  ],
  "GET /v1/domains/{domainId}": [
    "domainId"
  ],
  "GET /v1/domains/{domainId}/health": [
    "domainId",
    "include"
  ],
  "GET /v1/domains/{domainId}/unsubscribes": [
    "cursor",
    "domainId",
    "limit",
    "q",
    "scope"
  ],
  "GET /v1/domains/{domainId}/unsubscribes/export": [
    "domainId",
    "scope"
  ],
  "GET /v1/email-groups": [
    "cursor",
    "limit"
  ],
  "GET /v1/email-groups/{groupId}": [
    "groupId"
  ],
  "GET /v1/emails": [
    "cursor",
    "from",
    "groupId",
    "limit",
    "search",
    "sortBy",
    "status",
    "to"
  ],
  "GET /v1/emails/{emailId}": [
    "emailId",
    "emailVersionId",
    "include",
    "runId"
  ],
  "GET /v1/emails/{emailId}/comments": [
    "commentId",
    "cursor",
    "emailId",
    "include",
    "limit",
    "messagesCursor"
  ],
  "GET /v1/emails/{emailId}/inbox-placement-tests": [
    "cursor",
    "emailId",
    "limit"
  ],
  "GET /v1/emails/{emailId}/inbox-placement-tests/{testId}": [
    "emailId",
    "testId"
  ],
  "GET /v1/emails/audits/{auditId}": [
    "auditId",
    "cursor",
    "limit"
  ],
  "GET /v1/emails/client-previews/{previewId}": [
    "previewId"
  ],
  "GET /v1/fields": [
    "audienceId",
    "cursor",
    "include",
    "limit"
  ],
  "GET /v1/fields/{fieldName}": [
    "fieldName"
  ],
  "GET /v1/flows": [
    "brand",
    "category",
    "cursor",
    "kind",
    "limit",
    "semantic",
    "sort",
    "type"
  ],
  "GET /v1/flows/{slug}": [
    "include",
    "kind",
    "slug"
  ],
  "GET /v1/health": [],
  "GET /v1/help": [],
  "GET /v1/insights": [
    "cursor",
    "include",
    "limit",
    "severity",
    "state"
  ],
  "GET /v1/insights/{insightId}": [
    "insightId"
  ],
  "GET /v1/integrations": [
    "cursor",
    "limit"
  ],
  "GET /v1/integrations/events": [
    "cursor",
    "kind",
    "limit",
    "provider",
    "query"
  ],
  "GET /v1/integrations/events/{eventId}": [
    "eventId"
  ],
  "GET /v1/notifications": [
    "cursor",
    "limit",
    "type"
  ],
  "GET /v1/objects/{objectType}": [
    "cursor",
    "limit",
    "objectType",
    "search"
  ],
  "GET /v1/objects/{objectType}/{recordId}": [
    "objectType",
    "recordId"
  ],
  "GET /v1/relationships": [
    "cursor",
    "fromId",
    "fromType",
    "limit",
    "relationship",
    "toId",
    "toType"
  ],
  "GET /v1/schema": [],
  "GET /v1/sends": [
    "audienceRunId",
    "automationId",
    "automationRunId",
    "cursor",
    "emailId",
    "from",
    "kind",
    "limit",
    "messageClass",
    "status",
    "to",
    "triggerInstanceId"
  ],
  "GET /v1/sends/{sendId}": [
    "include",
    "sendId"
  ],
  "GET /v1/templates": [
    "brand",
    "category",
    "count",
    "cursor",
    "group",
    "groupBy",
    "limit",
    "query",
    "representation",
    "semantic"
  ],
  "GET /v1/templates/{templateId}": [
    "include",
    "templateId"
  ],
  "GET /v1/usage": [],
  "GET /v1/webhooks": [
    "cursor",
    "limit"
  ],
  "GET /v1/webhooks/{webhookId}": [
    "webhookId"
  ],
  "GET /v1/webhooks/{webhookId}/events": [
    "cursor",
    "limit",
    "webhookId"
  ],
  "GET /v1/webhooks/{webhookId}/events/{eventId}/attempts": [
    "cursor",
    "eventId",
    "limit",
    "webhookId"
  ],
  "GET /v1/website-tracking/runs": [
    "collectionState",
    "cursor",
    "domain",
    "limit",
    "outcome",
    "preset"
  ],
  "GET /v1/website-tracking/runs/{runId}": [
    "include",
    "runId"
  ],
  "GET /v1/website-tracking/runs/{runId}/artifacts": [
    "cursor",
    "kind",
    "limit",
    "runId",
    "stage"
  ],
  "GET /v1/website-tracking/runs/{runId}/emails": [
    "cursor",
    "limit",
    "runId",
    "stage"
  ],
  "GET /v1/website-tracking/runs/{runId}/insights": [
    "runId",
    "version"
  ],
  "PATCH /v1/audiences/{audienceId}": [
    "addEmails",
    "audienceId",
    "expectedUpdatedAt",
    "filters",
    "name",
    "removeEmails"
  ],
  "PATCH /v1/automations/{automationId}": [
    "automationId",
    "automationVersionId",
    "connections",
    "description",
    "dryRun",
    "expectedBaseDefinitionSha256",
    "expectedBaseVersionId",
    "expectedPausedAt",
    "name",
    "nodes",
    "paused",
    "published",
    "stopInFlight",
    "triggerEventId"
  ],
  "PATCH /v1/automations/triggers/{triggerEventId}": [
    "description",
    "payloadSchema",
    "title",
    "triggerEventId"
  ],
  "PATCH /v1/brand": [
    "emailDesign",
    "identity",
    "imageStyle"
  ],
  "PATCH /v1/contacts/{email}": [
    "consent",
    "email",
    "fields"
  ],
  "PATCH /v1/domains/{domainId}": [
    "defaultFromEmail",
    "defaultReplyToEmail",
    "defaultSenderName",
    "domainId",
    "sendingPurpose"
  ],
  "PATCH /v1/email-groups/{groupId}": [
    "emailIds",
    "groupId",
    "name"
  ],
  "PATCH /v1/emails/{emailId}": [
    "contentUrls",
    "emailId",
    "emailVersionId",
    "groupId",
    "imageUrls",
    "lang",
    "prompt",
    "subjectLine",
    "title"
  ],
  "PATCH /v1/schema": [
    "brandTimeZone",
    "expectedGeneration",
    "removeAttributes",
    "upsertAttributes",
    "upsertEdgeTypes",
    "upsertEventTypes",
    "upsertObjectTypes"
  ],
  "PATCH /v1/webhooks/{webhookId}": [
    "description",
    "endpoint",
    "events",
    "status",
    "webhookId"
  ],
  "POST /v1/api-keys": [
    "brandId",
    "name",
    "permissions",
    "replacesKeyId"
  ],
  "POST /v1/audiences": [
    "filters",
    "name"
  ],
  "POST /v1/audiences/{audienceId}/duplicate": [
    "audienceId"
  ],
  "POST /v1/audiences/from-events": [
    "cohort",
    "name"
  ],
  "POST /v1/automations": [
    "connections",
    "description",
    "dryRun",
    "name",
    "nodes",
    "triggerEventId"
  ],
  "POST /v1/automations/{automationId}/run": [
    "automationId",
    "dryRun",
    "gradualSend",
    "scheduledAt"
  ],
  "POST /v1/automations/{automationId}/test": [
    "automationId",
    "payload",
    "scenario",
    "testRecipient"
  ],
  "POST /v1/automations/audience-runs/{audienceRunId}/cancel": [
    "audienceRunId"
  ],
  "POST /v1/automations/audience-runs/{audienceRunId}/pause": [
    "audienceRunId"
  ],
  "POST /v1/automations/audience-runs/{audienceRunId}/resume": [
    "audienceRunId"
  ],
  "POST /v1/automations/runs/{automationRunId}/cancel": [
    "automationRunId",
    "reason"
  ],
  "POST /v1/automations/triggers": [
    "description",
    "payloadSchema",
    "title"
  ],
  "POST /v1/automations/triggers/{triggerEventId}/contract/validate": [
    "enforcement",
    "payload",
    "triggerEventId"
  ],
  "POST /v1/automations/triggers/{triggerEventId}/fire": [
    "payload",
    "triggerEventId"
  ],
  "POST /v1/automations/triggers/brew-events": [
    "domainId",
    "event",
    "scope"
  ],
  "POST /v1/automations/triggers/integration-events": [
    "eventId"
  ],
  "POST /v1/brands": [
    "excludePaths",
    "excludeSubdomains",
    "includePaths",
    "instructions",
    "url"
  ],
  "POST /v1/canvas/sessions": [
    "parentOrigin",
    "permissions",
    "target",
    "user"
  ],
  "POST /v1/canvas/sessions/{sessionId}/refresh": [
    "sessionId"
  ],
  "POST /v1/collect/alias": [
    "contactId",
    "email",
    "external",
    "mergePolicy",
    "previousId",
    "previousKind",
    "previousNamespace",
    "userId"
  ],
  "POST /v1/collect/batch": [
    "batch"
  ],
  "POST /v1/collect/group": [
    "anonymousId",
    "contactId",
    "email",
    "groupId",
    "objectType",
    "recordId",
    "relationship",
    "relationshipProperties",
    "sourceNamespace",
    "traits",
    "userId"
  ],
  "POST /v1/collect/identify": [
    "allowResubscribe",
    "anonymous",
    "anonymousId",
    "consent",
    "contactId",
    "createIfMissing",
    "email",
    "external",
    "firstName",
    "lastName",
    "locale",
    "mergePolicy",
    "subscribed",
    "timezone",
    "traits",
    "unsetTraits",
    "userId"
  ],
  "POST /v1/collect/track": [
    "anonymousId",
    "autoRegister",
    "category",
    "contactId",
    "createIfMissing",
    "email",
    "event",
    "external",
    "messageId",
    "objectRefs",
    "properties",
    "sentAt",
    "timestamp",
    "userId"
  ],
  "POST /v1/contacts": [
    "consent",
    "contacts",
    "customFields",
    "email",
    "firstName",
    "lastName",
    "subscribed",
    "validate"
  ],
  "POST /v1/contacts/{email}/erase": [
    "email"
  ],
  "POST /v1/contacts/batch-delete": [
    "emails"
  ],
  "POST /v1/contacts/import": [
    "consent",
    "contacts",
    "dryRun",
    "fileName",
    "onConflict",
    "validate"
  ],
  "POST /v1/contacts/import-csv": [
    "consent",
    "csv",
    "dateOrder",
    "dryRun",
    "fileName",
    "mapping",
    "onConflict",
    "validate"
  ],
  "POST /v1/contacts/merge": [
    "source",
    "target"
  ],
  "POST /v1/contacts/search": [
    "audienceId",
    "bucket",
    "count",
    "cursor",
    "filters",
    "groupBy",
    "include",
    "limit",
    "logic",
    "order",
    "search",
    "sort"
  ],
  "POST /v1/contacts/validate": [
    "emails"
  ],
  "POST /v1/content/add-image": [
    "imageUrl",
    "imageUrls",
    "uploadId"
  ],
  "POST /v1/content/animation": [
    "css",
    "format",
    "fps",
    "height",
    "html",
    "script",
    "seed",
    "title"
  ],
  "POST /v1/content/generate-image": [
    "adCreative",
    "aspectRatio",
    "background",
    "image1",
    "image2",
    "imageSize",
    "images",
    "maskImage",
    "mode",
    "prompt",
    "thinkingLevel"
  ],
  "POST /v1/content/gif": [
    "aspectRatio",
    "fps",
    "frameCount",
    "from",
    "imageUrl",
    "loop",
    "prompt",
    "videoUrl",
    "width"
  ],
  "POST /v1/content/html-to-png": [
    "html",
    "maxHeight",
    "width"
  ],
  "POST /v1/content/image-uploads": [
    "contentType",
    "fileName",
    "size"
  ],
  "POST /v1/content/transform": [
    "height",
    "imageUrl",
    "layerCount",
    "layers",
    "operation",
    "outputFormat",
    "prompt",
    "resolution",
    "subject",
    "width"
  ],
  "POST /v1/domains": [
    "customReturnPath",
    "name",
    "region",
    "sendingPurpose"
  ],
  "POST /v1/domains/{domainId}/unsubscribes": [
    "domainId",
    "emails"
  ],
  "POST /v1/domains/{domainId}/unsubscribes/import": [
    "column",
    "csv",
    "domainId"
  ],
  "POST /v1/domains/{domainId}/verify": [
    "domainId"
  ],
  "POST /v1/email-groups": [
    "emailIds",
    "name"
  ],
  "POST /v1/emails": [
    "category",
    "contentUrls",
    "groupId",
    "groupName",
    "imageUrls",
    "lang",
    "prompt",
    "referenceEmailId",
    "subjectLine",
    "title"
  ],
  "POST /v1/emails/{emailId}/client-previews": [
    "clients",
    "emailId",
    "emailVersionId"
  ],
  "POST /v1/emails/{emailId}/clone": [
    "emailId",
    "emailVersionId",
    "groupId",
    "groupName",
    "title"
  ],
  "POST /v1/emails/{emailId}/export": [
    "dryRun",
    "emailId",
    "provider",
    "senderEmail",
    "templateName"
  ],
  "POST /v1/emails/{emailId}/inbox-placement-tests": [
    "domainId",
    "emailId",
    "emailVersionId",
    "previewText",
    "providers",
    "subject"
  ],
  "POST /v1/emails/{emailId}/restore": [
    "emailId",
    "emailVersionId"
  ],
  "POST /v1/emails/audit": [
    "emailHtml",
    "emailId",
    "emailJsx",
    "emailVersionId",
    "previewText",
    "sendingPurpose",
    "subject"
  ],
  "POST /v1/emails/figma": [
    "figmaUrl",
    "format",
    "groupId",
    "groupName",
    "hrefMap",
    "subjectLine",
    "title"
  ],
  "POST /v1/emails/image": [
    "format",
    "groupId",
    "groupName",
    "imageUrl",
    "subjectLine",
    "title"
  ],
  "POST /v1/emails/import": [
    "baseUrl",
    "content",
    "format",
    "groupId",
    "groupName",
    "subjectLine",
    "title"
  ],
  "POST /v1/fields": [
    "fieldName",
    "fieldType"
  ],
  "POST /v1/objects/{objectType}": [
    "allowRestore",
    "attributes",
    "objectType",
    "recordId",
    "sourceKey",
    "sourceNamespace",
    "unsetAttributes"
  ],
  "POST /v1/payload-contracts/infer": [
    "example",
    "subjectKind"
  ],
  "POST /v1/query": [
    "dryRun",
    "explain",
    "query",
    "timeoutMs"
  ],
  "POST /v1/query/batch": [
    "queries"
  ],
  "POST /v1/query/funnel": [
    "cohort",
    "engagement",
    "maxConversionWindow",
    "steps",
    "window"
  ],
  "POST /v1/relationships": [
    "fromId",
    "fromType",
    "properties",
    "relationship",
    "toId",
    "toType",
    "unsetProperties"
  ],
  "POST /v1/search": [
    "cursor",
    "includeTotal",
    "limit",
    "query",
    "searchMode",
    "select",
    "target"
  ],
  "POST /v1/sends": [
    "audienceId",
    "consent",
    "domainId",
    "emailId",
    "emailVersionId",
    "from",
    "gradualSend",
    "payload",
    "previewText",
    "replyTo",
    "scheduledAt",
    "smartSend",
    "subject",
    "test",
    "to",
    "variables"
  ],
  "POST /v1/sends/{sendId}/cancel": [
    "sendId"
  ],
  "POST /v1/sends/{sendId}/pause": [
    "sendId"
  ],
  "POST /v1/sends/{sendId}/resume": [
    "sendId"
  ],
  "POST /v1/webhooks": [
    "description",
    "endpoint",
    "events"
  ],
  "POST /v1/webhooks/{webhookId}/events/{eventId}/replay": [
    "eventId",
    "webhookId"
  ],
  "POST /v1/webhooks/{webhookId}/rotate-secret": [
    "webhookId"
  ],
  "POST /v1/webhooks/{webhookId}/test": [
    "type",
    "webhookId"
  ],
  "POST /v1/website-tracking/runs": [
    "name",
    "overrides",
    "preset",
    "submissionKey",
    "targets",
    "url"
  ],
  "POST /v1/website-tracking/runs/{runId}/cancel": [
    "runId"
  ],
  "POST /v1/website-tracking/runs/{runId}/collection": [
    "collectionState",
    "runId"
  ],
  "POST /v1/website-tracking/runs/{runId}/insights/refresh": [
    "runId"
  ],
  "POST /v1/website-tracking/runs/{runId}/retry": [
    "runId"
  ],
  "PUT /v1/automations/triggers/{triggerEventId}/contract": [
    "enforcement",
    "fields",
    "name",
    "triggerEventId"
  ]
}
