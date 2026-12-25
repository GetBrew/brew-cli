import { analyticsAutomationsCommand } from './commands/analytics/automations'
import { analyticsCampaignsCommand } from './commands/analytics/campaigns'
import { analyticsEventCountsCommand } from './commands/analytics/event-counts'
import { analyticsEventsCommand } from './commands/analytics/events'
import { analyticsOverviewCommand } from './commands/analytics/overview'
import { analyticsSendsGetCommand } from './commands/analytics/sends/get'
import { analyticsSendsListCommand } from './commands/analytics/sends/list'
import { analyticsTriggerInstancesListCommand } from './commands/analytics/trigger-instances/list'
import { apiCommand } from './commands/api'
import { apiKeysCreateCommand } from './commands/api-keys/create'
import { apiKeysDeleteCommand } from './commands/api-keys/delete'
import { apiKeysListCommand } from './commands/api-keys/list'
import { audiencesCreateCommand } from './commands/audiences/create'
import { audiencesDeleteCommand } from './commands/audiences/delete'
import { audiencesDuplicateCommand } from './commands/audiences/duplicate'
import { audiencesFromEventsCommand } from './commands/audiences/from-events'
import { audiencesGetCommand } from './commands/audiences/get'
import { audiencesListCommand } from './commands/audiences/list'
import { audiencesUpdateCommand } from './commands/audiences/update'
import { automationsAudienceRunsCancelCommand } from './commands/automations/audience-runs/cancel'
import { automationsAudienceRunsControlCommand } from './commands/automations/audience-runs/control'
import { automationsAudienceRunsGetCommand } from './commands/automations/audience-runs/get'
import { automationsAudienceRunsListCommand } from './commands/automations/audience-runs/list'
import { automationsAudienceRunsPauseCommand } from './commands/automations/audience-runs/pause'
import { automationsAudienceRunsResumeCommand } from './commands/automations/audience-runs/resume'
import { automationsCreateCommand } from './commands/automations/create'
import { automationsDeleteCommand } from './commands/automations/delete'
import { automationsGetCommand } from './commands/automations/get'
import { automationsListCommand } from './commands/automations/list'
import { automationsPublishCommand } from './commands/automations/publish'
import { automationsRunCommand } from './commands/automations/run'
import { automationsRunsCancelCommand } from './commands/automations/runs/cancel'
import { automationsRunsGetCommand } from './commands/automations/runs/get'
import { automationsRunsListCommand } from './commands/automations/runs/list'
import { automationsTestCommand } from './commands/automations/test'
import { automationsTriggerInstancesGetCommand } from './commands/automations/trigger-instances/get'
import { automationsTriggerInstancesListCommand } from './commands/automations/trigger-instances/list'
import {
  automationsTriggersContractGetCommand,
  automationsTriggersContractPutCommand,
  automationsTriggersContractValidateCommand,
} from './commands/automations/triggers/contract'
import { automationsTriggersCreateCommand } from './commands/automations/triggers/create'
import { automationsTriggersDeleteCommand } from './commands/automations/triggers/delete'
import { automationsTriggersEnsureBrewEventCommand } from './commands/automations/triggers/ensure-brew-event'
import { automationsTriggersEnsureIntegrationEventCommand } from './commands/automations/triggers/ensure-integration-event'
import { automationsTriggersFireCommand } from './commands/automations/triggers/fire'
import { automationsTriggersGetCommand } from './commands/automations/triggers/get'
import { automationsTriggersListCommand } from './commands/automations/triggers/list'
import { automationsTriggersReadyCommand } from './commands/automations/triggers/ready'
import { automationsTriggersUpdateCommand } from './commands/automations/triggers/update'
import { automationsUnpublishCommand } from './commands/automations/unpublish'
import { automationsUpdateCommand } from './commands/automations/update'
import { brandDeleteImageCommand } from './commands/brand/delete-image'
import { brandGetCommand } from './commands/brand/get'
import { brandGetImagesCommand } from './commands/brand/get-images'
import { brandUpdateCommand } from './commands/brand/update'
import { brandsCreateCommand } from './commands/brands/create'
import { brandsGetCommand } from './commands/brands/get'
import { brandsListCommand } from './commands/brands/list'
import { canvasSessionsCreateCommand } from './commands/canvas/sessions/create'
import { canvasSessionsRefreshCommand } from './commands/canvas/sessions/refresh'
import { canvasSessionsRevokeCommand } from './commands/canvas/sessions/revoke'
import { chatsGetCommand } from './commands/chats/get'
import { chatsListCommand } from './commands/chats/list'
import { collectAliasCommand } from './commands/collect/alias'
import { collectBatchCommand } from './commands/collect/batch'
import { collectGroupCommand } from './commands/collect/group'
import { collectIdentifyCommand } from './commands/collect/identify'
import { collectTrackCommand } from './commands/collect/track'
import {
  configGetCommand,
  configListCommand,
  configSetCommand,
  configUnsetCommand,
} from './commands/config'
import { contactsCountCommand } from './commands/contacts/count'
import { contactsCountByCommand } from './commands/contacts/count-by'
import { contactsDeleteCommand } from './commands/contacts/delete'
import { contactsDeleteManyCommand } from './commands/contacts/delete-many'
import { contactsEraseCommand } from './commands/contacts/erase'
import { contactsGetCommand } from './commands/contacts/get'
import { contactsImportCommand } from './commands/contacts/import'
import { contactsImportCsvCommand } from './commands/contacts/import-csv'
import { contactsListCommand } from './commands/contacts/list'
import { contactsMergeCommand } from './commands/contacts/merge'
import { contactsSearchCommand } from './commands/contacts/search'
import { contactsTimelineCommand } from './commands/contacts/timeline'
import { contactsUpdateCommand } from './commands/contacts/update'
import { contactsUpsertCommand } from './commands/contacts/upsert'
import { contactsUpsertManyCommand } from './commands/contacts/upsert-many'
import { contactsValidateCommand } from './commands/contacts/validate'
import { contentAddImageCommand } from './commands/content/add-image'
import { contentAnimationCommand } from './commands/content/animation'
import { contentCreateImageUploadCommand } from './commands/content/create-image-upload'
import { contentGenerateImageCommand } from './commands/content/generate-image'
import { contentGifCommand } from './commands/content/gif'
import { contentHtmlToPngCommand } from './commands/content/html-to-png'
import { contentTransformCommand } from './commands/content/transform'
import { contentUploadImageCommand } from './commands/content/upload-image'
import { contractsInferCommand } from './commands/contracts/infer'
import { docsApiCommand, docsCommand } from './commands/docs'
import { doctorCommand } from './commands/doctor'
import { domainsAddCommand } from './commands/domains/add'
import { domainsDeleteCommand } from './commands/domains/delete'
import { domainsGetCommand } from './commands/domains/get'
import { domainsHealthCommand } from './commands/domains/health'
import { domainsListCommand } from './commands/domains/list'
import { domainsUnsubscribesAddCommand } from './commands/domains/unsubscribes/add'
import { domainsUnsubscribesExportCommand } from './commands/domains/unsubscribes/export'
import { domainsUnsubscribesImportCommand } from './commands/domains/unsubscribes/import'
import { domainsUnsubscribesListCommand } from './commands/domains/unsubscribes/list'
import { domainsUnsubscribesRemoveCommand } from './commands/domains/unsubscribes/remove'
import { domainsUpdateCommand } from './commands/domains/update'
import { domainsVerifyCommand } from './commands/domains/verify'
import { emailsAuditCommand } from './commands/emails/audit'
import { emailsCloneCommand } from './commands/emails/clone'
import { emailsCommentsListCommand } from './commands/emails/comments/list'
import { emailsCreateInboxPlacementTestCommand } from './commands/emails/create-inbox-placement-test'
import { emailsDeleteCommand } from './commands/emails/delete'
import { emailsEditCommand } from './commands/emails/edit'
import { emailsExportCommand } from './commands/emails/export'
import { emailsGenerateCommand } from './commands/emails/generate'
import { emailsGetCommand } from './commands/emails/get'
import { emailsGetAuditCommand } from './commands/emails/get-audit'
import { emailsGetClientPreviewCommand } from './commands/emails/get-client-preview'
import { emailsGetInboxPlacementResultsCommand } from './commands/emails/get-inbox-placement-results'
import { emailsGroupsCreateCommand } from './commands/emails/groups/create'
import { emailsGroupsDeleteCommand } from './commands/emails/groups/delete'
import { emailsGroupsGetCommand } from './commands/emails/groups/get'
import { emailsGroupsListCommand } from './commands/emails/groups/list'
import { emailsGroupsUpdateCommand } from './commands/emails/groups/update'
import { emailsImportCommand } from './commands/emails/import'
import { emailsImportFigmaCommand } from './commands/emails/import-figma'
import { emailsImportImageCommand } from './commands/emails/import-image'
import { emailsInboxPlacementTestsGetCommand } from './commands/emails/inbox-placement-tests/get'
import { emailsListCommand } from './commands/emails/list'
import { emailsPreviewClientsCommand } from './commands/emails/preview-clients'
import { emailsRestoreCommand } from './commands/emails/restore'
import { emailsSendCommand } from './commands/emails/send'
import { fieldsCreateCommand } from './commands/fields/create'
import { fieldsDeleteCommand } from './commands/fields/delete'
import { fieldsGetCommand } from './commands/fields/get'
import { fieldsListCommand } from './commands/fields/list'
import { flowsGetCommand } from './commands/flows/get'
import { flowsListCommand } from './commands/flows/list'
import { healthCommand } from './commands/health'
import { insightsGetCommand } from './commands/insights/get'
import { insightsListCommand } from './commands/insights/list'
import { integrationsEventsGetCommand } from './commands/integrations/events/get'
import { integrationsEventsListCommand } from './commands/integrations/events/list'
import { integrationsListCommand } from './commands/integrations/list'
import { loginCommand } from './commands/login'
import { logoutCommand } from './commands/logout'
import { notificationsListCommand } from './commands/notifications/list'
import { objectsDeleteCommand } from './commands/objects/delete'
import { objectsGetCommand } from './commands/objects/get'
import { objectsListCommand } from './commands/objects/list'
import { objectsUpsertCommand } from './commands/objects/upsert'
import { queryBatchCommand } from './commands/query/batch'
import { queryFunnelCommand } from './commands/query/funnel'
import { queryRunCommand } from './commands/query/run'
import { relationshipsDeleteCommand } from './commands/relationships/delete'
import { relationshipsListCommand } from './commands/relationships/list'
import { relationshipsUpsertCommand } from './commands/relationships/upsert'
import { schemaGetCommand } from './commands/schema/get'
import { schemaPatchCommand } from './commands/schema/patch'
import { searchRunCommand } from './commands/search/run'
import { sendsCancelCommand } from './commands/sends/cancel'
import { sendsGetCommand } from './commands/sends/get'
import { sendsListCommand } from './commands/sends/list'
import { sendsPauseCommand } from './commands/sends/pause'
import { sendsResumeCommand } from './commands/sends/resume'
import { templatesGetCommand } from './commands/templates/get'
import { templatesListCommand } from './commands/templates/list'
import { typesCommand } from './commands/types'
import { usageCommand } from './commands/usage'
import { webhooksAttemptsCommand } from './commands/webhooks/attempts'
import { webhooksCreateCommand } from './commands/webhooks/create'
import { webhooksDeleteCommand } from './commands/webhooks/delete'
import { webhooksEventsCommand } from './commands/webhooks/events'
import { webhooksGetCommand } from './commands/webhooks/get'
import { webhooksListCommand } from './commands/webhooks/list'
import { webhooksReplayCommand } from './commands/webhooks/replay'
import { webhooksRotateSecretCommand } from './commands/webhooks/rotate-secret'
import { webhooksTestCommand } from './commands/webhooks/test'
import { webhooksUpdateCommand } from './commands/webhooks/update'
import { websiteTrackingArtifactsCommand } from './commands/website-tracking/artifacts'
import { websiteTrackingCancelCommand } from './commands/website-tracking/cancel'
import { websiteTrackingCreateCommand } from './commands/website-tracking/create'
import { websiteTrackingEmailsCommand } from './commands/website-tracking/emails'
import { websiteTrackingGetCommand } from './commands/website-tracking/get'
import { websiteTrackingInsightsCommand } from './commands/website-tracking/insights'
import { websiteTrackingListCommand } from './commands/website-tracking/list'
import { websiteTrackingRefreshInsightsCommand } from './commands/website-tracking/refresh-insights'
import { websiteTrackingRetryCommand } from './commands/website-tracking/retry'
import { websiteTrackingSetCollectionCommand } from './commands/website-tracking/set-collection'
import { whoamiCommand } from './commands/whoami'
import type { CommandSpec } from './lib/define-command'

export const ALL_COMMANDS: readonly CommandSpec[] = [
  webhooksListCommand,
  webhooksCreateCommand,
  webhooksGetCommand,
  webhooksUpdateCommand,
  webhooksDeleteCommand,
  webhooksRotateSecretCommand,
  webhooksEventsCommand,
  webhooksAttemptsCommand,
  webhooksReplayCommand,
  webhooksTestCommand,
  websiteTrackingCreateCommand,
  websiteTrackingListCommand,
  websiteTrackingGetCommand,
  websiteTrackingArtifactsCommand,
  websiteTrackingInsightsCommand,
  websiteTrackingEmailsCommand,
  websiteTrackingRetryCommand,
  websiteTrackingCancelCommand,
  websiteTrackingSetCollectionCommand,
  websiteTrackingRefreshInsightsCommand,

  loginCommand,
  logoutCommand,
  whoamiCommand,
  configListCommand,
  configGetCommand,
  configSetCommand,
  configUnsetCommand,
  contactsListCommand,
  contactsSearchCommand,
  contactsGetCommand,
  contactsCountCommand,
  contactsCountByCommand,
  contactsUpsertCommand,
  contactsUpsertManyCommand,
  contactsUpdateCommand,
  contactsDeleteCommand,
  contactsDeleteManyCommand,
  contactsTimelineCommand,
  contactsMergeCommand,
  contactsEraseCommand,
  contactsValidateCommand,
  contactsImportCommand,
  contactsImportCsvCommand,
  collectIdentifyCommand,
  collectTrackCommand,
  collectGroupCommand,
  collectAliasCommand,
  collectBatchCommand,
  objectsListCommand,
  objectsUpsertCommand,
  objectsGetCommand,
  objectsDeleteCommand,
  relationshipsListCommand,
  relationshipsUpsertCommand,
  relationshipsDeleteCommand,
  queryRunCommand,
  queryBatchCommand,
  queryFunnelCommand,
  searchRunCommand,
  schemaGetCommand,
  schemaPatchCommand,
  fieldsListCommand,
  fieldsGetCommand,
  fieldsCreateCommand,
  fieldsDeleteCommand,
  emailsListCommand,
  emailsGroupsListCommand,
  emailsGroupsGetCommand,
  emailsGroupsCreateCommand,
  emailsGroupsUpdateCommand,
  emailsGroupsDeleteCommand,
  emailsGetCommand,
  emailsCommentsListCommand,
  emailsGenerateCommand,
  emailsImportCommand,
  emailsImportFigmaCommand,
  emailsImportImageCommand,
  emailsEditCommand,
  emailsCloneCommand,
  emailsRestoreCommand,
  emailsDeleteCommand,
  emailsExportCommand,
  emailsAuditCommand,
  emailsGetAuditCommand,
  emailsPreviewClientsCommand,
  emailsGetClientPreviewCommand,
  emailsCreateInboxPlacementTestCommand,
  emailsGetInboxPlacementResultsCommand,
  emailsInboxPlacementTestsGetCommand,
  emailsSendCommand,
  sendsListCommand,
  sendsGetCommand,
  sendsCancelCommand,
  sendsPauseCommand,
  sendsResumeCommand,
  typesCommand,
  audiencesListCommand,
  audiencesGetCommand,
  audiencesCreateCommand,
  audiencesUpdateCommand,
  audiencesDuplicateCommand,
  audiencesFromEventsCommand,
  audiencesDeleteCommand,
  automationsListCommand,
  automationsGetCommand,
  automationsCreateCommand,
  automationsUpdateCommand,
  automationsPublishCommand,
  automationsUnpublishCommand,
  automationsDeleteCommand,
  automationsTestCommand,
  automationsRunCommand,
  automationsTriggersListCommand,
  automationsTriggersGetCommand,
  automationsTriggersReadyCommand,
  automationsTriggersContractGetCommand,
  automationsTriggersContractPutCommand,
  automationsTriggersContractValidateCommand,
  contractsInferCommand,
  automationsTriggersCreateCommand,
  automationsTriggersEnsureBrewEventCommand,
  automationsTriggersEnsureIntegrationEventCommand,
  automationsTriggersUpdateCommand,
  automationsTriggersDeleteCommand,
  automationsTriggersFireCommand,
  automationsRunsListCommand,
  automationsRunsGetCommand,
  automationsRunsCancelCommand,
  automationsAudienceRunsListCommand,
  automationsAudienceRunsGetCommand,
  automationsAudienceRunsPauseCommand,
  automationsAudienceRunsResumeCommand,
  automationsAudienceRunsCancelCommand,
  automationsAudienceRunsControlCommand,
  automationsTriggerInstancesListCommand,
  automationsTriggerInstancesGetCommand,
  analyticsOverviewCommand,
  analyticsCampaignsCommand,
  analyticsAutomationsCommand,
  analyticsEventsCommand,
  analyticsEventCountsCommand,
  analyticsSendsListCommand,
  analyticsSendsGetCommand,
  analyticsTriggerInstancesListCommand,
  insightsListCommand,
  insightsGetCommand,
  brandGetCommand,
  brandUpdateCommand,
  brandGetImagesCommand,
  brandDeleteImageCommand,
  brandsListCommand,
  brandsGetCommand,
  brandsCreateCommand,
  apiKeysListCommand,
  apiKeysCreateCommand,
  apiKeysDeleteCommand,
  domainsListCommand,
  domainsGetCommand,
  domainsAddCommand,
  domainsVerifyCommand,
  domainsHealthCommand,
  domainsUpdateCommand,
  domainsDeleteCommand,
  domainsUnsubscribesListCommand,
  domainsUnsubscribesAddCommand,
  domainsUnsubscribesRemoveCommand,
  domainsUnsubscribesImportCommand,
  domainsUnsubscribesExportCommand,
  contentGenerateImageCommand,
  contentGifCommand,
  contentAnimationCommand,
  contentTransformCommand,
  contentHtmlToPngCommand,
  contentAddImageCommand,
  contentCreateImageUploadCommand,
  contentUploadImageCommand,
  templatesListCommand,
  templatesGetCommand,
  flowsListCommand,
  flowsGetCommand,
  integrationsListCommand,
  integrationsEventsListCommand,
  integrationsEventsGetCommand,
  chatsListCommand,
  chatsGetCommand,
  canvasSessionsCreateCommand,
  canvasSessionsRefreshCommand,
  canvasSessionsRevokeCommand,
  notificationsListCommand,
  healthCommand,
  usageCommand,
  doctorCommand,
  docsCommand,
  docsApiCommand,
  apiCommand,
]
