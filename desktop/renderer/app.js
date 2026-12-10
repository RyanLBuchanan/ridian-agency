/* Ridian Agency desktop renderer.
 *
 * Talks to the local FastAPI backend at http://127.0.0.1:8000 via fetch().
 * Layout: persistent left sidebar (mode + recent runs + outputs) +
 * workspace (header + body with welcome / input / run states).
 */

const BACKEND = (window.ridian && window.ridian.backendOrigin) || 'http://127.0.0.1:8000';

const EXAMPLE_TASK =
  "Research practical AI consulting opportunities for small businesses in Gulf Shores, Orange Beach, Foley, and Fairhope Alabama.";

const DEFAULT_EMAIL_SUBJECT = 'Ridian Agency Draft Email Output';

/* ============================================================ */
/*                       PROMPT LIBRARIES                        */
/* ============================================================ */

const PROMPT_CATEGORIES = [
  {
    id: 'market-research', label: 'Market Research',
    prompts: [
      'Research practical AI consulting opportunities for small businesses in Baldwin County, Alabama. Focus on industries, pain points, competitors, and first outreach opportunities.',
      'Research AI workflow automation opportunities for healthcare clinics, dental offices, and wellness providers in Lower Alabama.',
      'Research how local tourism and hospitality businesses could use AI for guest communication, scheduling, reviews, and operations.',
    ],
  },
  {
    id: 'client-outreach', label: 'Client Outreach',
    prompts: [
      'Create a concise outreach package for a local business owner explaining how AI workflow automation could save time, reduce missed follow-ups, and improve customer communication.',
      'Draft a professional introductory email to a chamber of commerce director proposing a short AI productivity presentation for local businesses.',
      'Create a follow-up email after an AI consulting conversation, summarizing the opportunity and suggesting next steps.',
    ],
  },
  {
    id: 'slide-decks', label: 'Slide Decks',
    prompts: [
      'Create a 7-slide outline for a presentation titled "Practical AI for Small Business Owners." Include pain points, examples, workflow ideas, and a simple call to action.',
      'Create a chamber of commerce lunch-and-learn slide outline about AI productivity tools for local businesses.',
      'Create a sales presentation outline for Ridian Technologies explaining market research agents, document generation, and email workflow support.',
    ],
  },
  {
    id: 'internal-productivity', label: 'Internal Productivity',
    prompts: [
      'Create a weekly business development plan for Ridian Technologies focused on outreach, follow-ups, demos, content creation, and partnership opportunities.',
      'Create a prioritized task plan for turning Ridian Agency into a polished local desktop product.',
      'Create a founder operating brief summarizing the next 5 actions, risks, and opportunities for Ridian Technologies this week.',
    ],
  },
  {
    id: 'industry-specific', label: 'Industry-Specific',
    prompts: [
      'Research AI automation opportunities for HVAC, plumbing, and electrical companies in Baldwin County.',
      'Research AI productivity opportunities for real estate agents and property managers in coastal Alabama.',
      'Research AI support workflows for educators, instructional designers, and training departments.',
    ],
  },
];

// Open Gulf content operating system — platform-first prompt library.
//
// Tabs are organized by PLATFORM (not by brand) so the operator chooses
// where the content lives first, then the prompt encodes the platform's
// role in the Open Gulf ecosystem:
//   TikTok        = The Spark         (curiosity, "wait, what?")
//   YouTube       = The Heart         (depth, teaching, trust)
//   Instagram     = The Face          (visual identity, warm Gulf Coast futurism)
//   LinkedIn      = The Brain         (professional authority, AI education credibility)
//   X / Twitter   = The Signal Stream (rapid ideas, sharp observations)
// Plus two cross-platform scenario tabs (Existing Footage, Weekly Planning).
//
// Each prompt pre-fills the social form. The channel value drives Drive
// folder routing in google_drive_service.map_channel_to_path. Platforms
// without dedicated routing rules (Instagram, X / Twitter) currently use
// channel='Custom' and land under Social Media / Custom — see the
// follow-up note in the deliverable summary.
const SOCIAL_PROMPT_CATEGORIES = [
  {
    id: 'tiktok', label: 'TikTok',
    prompts: [
      { text: 'Create a 20–30 second Open Gulf TikTok that sparks curiosity about one unconventional AI strategy.',
        fields: { channel: 'Open Gulf TikTok', starting_point: 'I have a topic', content_format: 'Short-form video',
          topic_notes: 'Open Gulf TikTok = THE SPARK. 20–30 seconds. One hook, one reframe, one example, one redirect to YouTube. Spark curiosity about one unconventional AI strategy — flip a common assumption.' } },
      { text: 'Create a TikTok hook and script showing why people should stop treating ChatGPT like Google.',
        fields: { channel: 'Open Gulf TikTok', starting_point: 'I have a topic', content_format: 'Short-form video',
          topic_notes: 'Open Gulf TikTok = THE SPARK. Hook + script: why people should stop treating ChatGPT like Google. Make the contrast vivid. End with a soft redirect to the YouTube deep-dive.' } },
      { text: 'Create a short TikTok that uses one clear AI insight, one example, and one redirect to YouTube.',
        fields: { channel: 'Open Gulf TikTok', starting_point: 'I have a topic', content_format: 'Short-form video',
          topic_notes: 'Open Gulf TikTok = THE SPARK. Structure: one clear AI insight + one concrete example + one redirect to YouTube. Get them curious enough to click through.' } },
    ],
  },
  {
    id: 'youtube', label: 'YouTube',
    prompts: [
      { text: 'Create a YouTube episode outline that expands a TikTok idea into a deeper Open Gulf teaching segment.',
        fields: { channel: 'Open Gulf YouTube', starting_point: 'I have a topic', content_format: 'Long-form YouTube video',
          topic_notes: 'Open Gulf YouTube = THE HEART. Expand a TikTok idea into a 6–10 minute teaching segment. Trust, depth, teaching, philosophy, storytelling, human connection. Warm, educator-friendly, reflective.' } },
      { text: 'Create a 6–10 minute YouTube script about using AI as a strategic thinking partner.',
        fields: { channel: 'Open Gulf YouTube', starting_point: 'I have a topic', content_format: 'Long-form YouTube video',
          topic_notes: 'Open Gulf YouTube = THE HEART. 6–10 minute script: using AI as a strategic thinking partner (not a search box). Cover the mindset shift, practical examples, one exercise the viewer can do today.' } },
      { text: 'Create a YouTube breakdown that teaches role, context, goal, output format, guardrails, and clarifying questions.',
        fields: { channel: 'Open Gulf YouTube', starting_point: 'I have a topic', content_format: 'Long-form YouTube video',
          topic_notes: 'Open Gulf YouTube = THE HEART. Teaching breakdown of the six-part prompt structure: role, context, goal, output format, guardrails, clarifying questions. Worked example for each part. Depth + warmth.' } },
    ],
  },
  {
    id: 'instagram', label: 'Instagram',
    prompts: [
      { text: 'Create an Instagram Reel concept using warm Gulf Coast futurism visuals to explain one AI idea.',
        fields: { channel: 'Open Gulf Instagram', starting_point: 'I have a topic', content_format: 'Short-form video',
          topic_notes: 'Open Gulf Instagram Reel concept. Platform: Instagram. Open Gulf Instagram = THE FACE — visual identity, aesthetic presence, emotional tone. Warm Gulf Coast futurism (teal + amber palette, sunsets, ocean waves, calm technology). Include shot list, on-screen captions, voiceover sketch, IG caption (~150–300 chars), 5–8 hashtags.' } },
      { text: 'Create an Instagram carousel that turns an Open Gulf AI insight into 5 simple visual slides.',
        fields: { channel: 'Open Gulf Instagram', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf Instagram carousel: turn one AI insight into 5 simple, visually clean slides. Platform: Instagram. Open Gulf Instagram = THE FACE. Provide slide-by-slide copy + visual direction (Gulf Coast palette: teal + amber). Include the post caption, hashtags, and a suggested first comment.' } },
      { text: 'Create a reflective Instagram caption about learning to use AI with less fear and more curiosity.',
        fields: { channel: 'Open Gulf Instagram', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf Instagram caption (single image post). Platform: Instagram. Open Gulf Instagram = THE FACE. Reflective: learning to use AI with less fear and more curiosity. Photo concept + caption (~150–300 chars suited for IG) + 3–6 hashtags + alt text. Warm, human-centered, calm.' } },
    ],
  },
  {
    id: 'linkedin', label: 'LinkedIn',
    prompts: [
      { text: 'Create a professional LinkedIn post about why educators and professionals should treat AI as a thinking partner, not a search box.',
        fields: { channel: 'Open Gulf LinkedIn', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf LinkedIn = THE BRAIN. Professional authority, AI education credibility. Post: why educators and professionals should treat AI as a thinking partner, not a search box. Concrete, useful, non-hype.' } },
      { text: 'Create a LinkedIn thought-leadership post connecting prompt strategy to the future of learning and work.',
        fields: { channel: 'Open Gulf LinkedIn', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf LinkedIn = THE BRAIN. Thought-leadership: connect prompt strategy to the future of learning and work. Position Ryan as a credible, calm voice on AI education. Avoid AI-bro tone.' } },
      { text: 'Create a concise LinkedIn post that introduces Open Gulf as a human-centered AI education media project.',
        fields: { channel: 'Open Gulf LinkedIn', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf LinkedIn = THE BRAIN. Concise introduction of Open Gulf as a human-centered AI education media project. 900–1500 chars. Mission (warm + reflective + practical), audience (educators, entrepreneurs, professionals), soft CTA.' } },
    ],
  },
  {
    id: 'x-twitter', label: 'X / Twitter',
    prompts: [
      { text: 'Create 10 short Open Gulf posts from one AI insight.',
        fields: { channel: 'Open Gulf X / Twitter', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf X / Twitter = THE SIGNAL STREAM. Platform: X. 10 short posts (each ≤ 280 chars) all derived from ONE AI insight. Each post stands alone. Number them. Open Gulf voice — rapid ideas, sharp observations, philosophical questions, thinking out loud.' } },
      { text: 'Create a sharp X thread about why better AI conversations start with better context.',
        fields: { channel: 'Open Gulf X / Twitter', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf X / Twitter = THE SIGNAL STREAM. Platform: X (thread). 6–10 tweets: why better AI conversations start with better context. Open Gulf voice — thoughtful, sharp, not preachy. Strong first tweet that earns the click-through. End with a CTA.' } },
      { text: 'Create short idea fragments about AI, education, creativity, and the future of work.',
        fields: { channel: 'Open Gulf X / Twitter', starting_point: 'I have a topic', content_format: 'Caption/post only',
          topic_notes: 'Open Gulf X / Twitter = THE SIGNAL STREAM. Platform: X. 8–12 short idea fragments suitable for live testing. Topics: AI, education, creativity, future of work. Reflective, warm, philosophical. Each ≤ 280 chars. Number them.' } },
    ],
  },
  {
    id: 'existing-footage', label: 'Existing Footage',
    prompts: [
      { text: 'Turn this recorded clip into platform-specific outputs for TikTok, YouTube Shorts, Instagram, LinkedIn, and X / Twitter.',
        fields: { channel: 'Custom', starting_point: 'I have existing footage or a thumbnail', content_format: 'Repurposed clip',
          media_notes: '(Describe your recorded clip here — what is on screen, what you said, the mood, the length, any on-screen text.)',
          topic_notes: 'Repurpose ONE recorded clip into platform-specific outputs for all five Open Gulf platforms: TikTok (the spark), YouTube Shorts (the heart, compressed), Instagram (the face), LinkedIn (the brain), X / Twitter (the signal stream). Adapt — do not duplicate. Each platform gets its own hook, copy, caption, and posting checklist.' } },
      { text: 'Analyze this footage description and create the best Open Gulf short-form post package for the most suitable platform.',
        fields: { channel: 'Custom', starting_point: 'I have existing footage or a thumbnail', content_format: 'Short-form video',
          media_notes: '(Describe the footage in detail — composition, subject, mood, length, any audio.)',
          topic_notes: 'Analyze the footage. Recommend ONE best-fit Open Gulf platform (TikTok / Instagram Reel / YouTube Short / LinkedIn video) and explain in one sentence why. Then produce a complete platform-shaped post package for that platform only.' } },
      { text: 'Repurpose this existing video into a hook, script, caption, hashtags, and posting checklist.',
        fields: { channel: 'Custom', starting_point: 'I have existing footage or a thumbnail', content_format: 'Short-form video',
          media_notes: '(Describe your existing video — visuals, what was said, mood, length.)',
          topic_notes: 'Repurpose the existing video into a complete posting package: hook, tightened script, caption, hashtags, posting checklist. Work with the material as given — do not invent new topics. Open Gulf voice.' } },
    ],
  },
  {
    id: 'weekly-planning', label: 'Weekly Planning',
    prompts: [
      { text: 'Create a 7-day Open Gulf content plan across TikTok, YouTube, Instagram, LinkedIn, and X / Twitter from one core weekly theme.',
        fields: { channel: 'Custom', starting_point: 'Generate ideas from scratch', content_format: 'Content calendar', output_depth: 'Weekly content plan',
          topic_notes: 'Open Gulf 7-day content plan across all five platforms (TikTok = spark, YouTube = heart, LinkedIn = brain, Instagram = face, X / Twitter = signal stream). Pick ONE core weekly theme and adapt it per platform — do not duplicate. For each day list: platform, post topic, hook, format, suggested visual, CTA, repurpose idea, best audience angle.' } },
      { text: 'Create a weekly content map where TikTok sparks curiosity, YouTube teaches deeply, LinkedIn builds authority, Instagram builds identity, and X / Twitter tests short ideas.',
        fields: { channel: 'Custom', starting_point: 'Generate ideas from scratch', content_format: 'Content calendar', output_depth: 'Weekly content plan',
          topic_notes: 'Open Gulf weekly content map. Each platform has a distinct role: TikTok sparks curiosity (20–30s, one reframe), YouTube teaches deeply (6–10 min teaching), LinkedIn builds authority (900–1500 char post), Instagram builds identity (visual / aesthetic), X / Twitter tests short ideas (sharp fragments). Plan 7 days with this division of labor.' } },
      { text: 'Create a weekly Open Gulf publishing plan for AI productivity, education, creativity, and human-centered technology.',
        fields: { channel: 'Custom', starting_point: 'Generate ideas from scratch', content_format: 'Content calendar', output_depth: 'Weekly content plan',
          topic_notes: 'Open Gulf weekly publishing plan. Themes to weave through the week: AI productivity, education, creativity, human-centered technology. All five platforms (TikTok, YouTube, Instagram, LinkedIn, X / Twitter). Pick a tentpole topic for the week and spin it across formats — TikTok hook, YouTube teaching, LinkedIn authority, Instagram visual, X fragments.' } },
    ],
  },
];

const SOCIAL_FIELD_MAP = {
  channel: 'socialChannel',
  starting_point: 'socialStartingPoint',
  content_format: 'socialContentFormat',
  goal: 'socialGoal',
  output_depth: 'socialOutputDepth',
  media_notes: 'socialMediaNotes',
  topic_notes: 'socialTopicNotes',
};

/* ============================================================ */
/*                       SETTINGS FIELDS                         */
/* ============================================================ */

const SETTINGS_FIELDS = [
  'operator_name', 'operator_email', 'default_to_email', 'company_name',
  'anthropic_model', 'anthropic_research_model', 'anthropic_script_model',
  'openai_model', 'openai_tts_voice', 'openai_tts_model',
  'smtp_host', 'smtp_port', 'smtp_username', 'smtp_from_email',
  'google_drive_root_folder_id',
  'operator_run_cost_ceiling_usd',
  'operator_monthly_budget_usd',
  'operator_global_hotkey',
  'quickbooks_client_id',
  'quickbooks_environment',
  'appearance',
  'twilio_account_sid', 'twilio_from_number', 'sms_recipient_allowlist',
  'owner_workspace_url',
];
const SETTINGS_SECRET_FIELDS = ['anthropic_api_key', 'openai_api_key', 'smtp_password',
  'quickbooks_client_secret', 'twilio_auth_token'];
// Bool fields are stored on the backend as "true"/"false" strings but rendered
// as checkboxes here. Handled separately because FormData omits unchecked
// boxes entirely (which would otherwise look like "unset" instead of "false").
const SETTINGS_BOOL_FIELDS = ['operator_auto_upload_drive', 'companion_enabled',
  'companion_push_enabled', 'watch_push_enabled'];
// Per-field default when the key is missing entirely — must mirror the
// backend: auto-upload defaults ON, companion (a network surface) OFF,
// push notifications OFF, watch pushes ON (they only matter once push
// itself is on, and Ryan asked for them by name).
const SETTINGS_BOOL_DEFAULTS = {
  operator_auto_upload_drive: 'true',
  companion_enabled: 'false',
  companion_push_enabled: 'false',
  watch_push_enabled: 'true',
};

/* ============================================================ */
/*                    TABS PER WORKFLOW MODE                     */
/* ============================================================ */

const TABS_BUSINESS = [
  { label: 'Review & Publish',  panel: 'review-publish-card' },
  { label: 'Actions',           panel: 'actions-card' },
  { label: 'Files',             panel: 'artifact-folder-card' },
  { label: 'Research',          panel: 'research-card' },
  { label: 'Business Document', panel: 'business-document-card' },
  { label: 'Slide Outline',     panel: 'slide-outline-card' },
  { label: 'Draft Email',       panel: 'draft-email-card' },
];

const TABS_SOCIAL = [
  { label: 'Review & Publish',  panel: 'review-publish-card' },
  { label: 'Actions',           panel: 'actions-card' },
  { label: 'Files',             panel: 'artifact-folder-card' },
  { label: 'Content Package',   panel: 'social-content-package-card' },
  { label: 'Script',            panel: 'social-script-card' },
  { label: 'Caption',           panel: 'social-caption-card' },
  { label: 'Checklist',         panel: 'social-checklist-card' },
  { label: 'Visual Production', panel: 'social-visual-production-card' },
];

const TABS_AGENTIC = [
  { label: 'Review & Publish', panel: 'review-publish-card' },
  { label: 'Actions',          panel: 'actions-card' },
  { label: 'Files',            panel: 'artifact-folder-card' },
  { label: 'Brief',            panel: 'agentic-brief-card' },
];

const TABS_NOTEBOOKLM = [
  { label: 'Review & Publish', panel: 'review-publish-card' },
  { label: 'Actions',          panel: 'actions-card' },
  { label: 'Files',            panel: 'artifact-folder-card' },
  { label: 'Package',          panel: 'notebooklm-package-card' },
];

/* ============================================================ */
/*                REVIEW & PUBLISH CHECKLISTS                    */
/* ============================================================ */
/* Session-only state — each new workflow run resets the boxes by
 * re-rendering the list. No persistence across app restarts. */

const REVIEW_CHECKLIST_BUSINESS = [
  { id: 'rv-bus-research',  text: 'Review research summary',         actionPanel: 'research-card',          actionLabel: 'Open' },
  { id: 'rv-bus-document',  text: 'Review business document',        actionPanel: 'business-document-card', actionLabel: 'Open' },
  { id: 'rv-bus-slides',    text: 'Review slide outline',            actionPanel: 'slide-outline-card',     actionLabel: 'Open' },
  { id: 'rv-bus-email',     text: 'Review draft email',              actionPanel: 'draft-email-card',       actionLabel: 'Open' },
  { id: 'rv-bus-export',    text: 'Export or upload the package',    actionPanel: 'actions-card',           actionLabel: 'Open' },
  { id: 'rv-bus-send',      text: 'Send approved email if desired',  actionPanel: 'draft-email-card',       actionLabel: 'Open' },
];

const REVIEW_CHECKLIST_SOCIAL = [
  { id: 'rv-soc-content',   text: 'Review content package',                                actionPanel: 'social-content-package-card',        actionLabel: 'Open' },
  { id: 'rv-soc-script',    text: 'Review script',                                          actionPanel: 'social-script-card',                actionLabel: 'Open' },
  { id: 'rv-soc-caption',   text: 'Review caption',                                         actionPanel: 'social-caption-card',               actionLabel: 'Open' },
  { id: 'rv-soc-checklist', text: 'Review posting checklist',                               actionPanel: 'social-checklist-card',             actionLabel: 'Open' },
  { id: 'rv-soc-visual',    text: 'Review visual production plan',                          actionPanel: 'social-visual-production-card',     actionLabel: 'Open' },
  { id: 'rv-soc-upload',    text: 'Upload package to Google Drive if desired',              actionPanel: 'actions-card',                      actionLabel: 'Open' },
  { id: 'rv-soc-publish',   text: 'Manually publish or schedule on the chosen platform',    actionPanel: null,                                actionLabel: null },
];

const REVIEW_CHECKLIST_AGENTIC = [
  { id: 'rv-agt-summary',  text: 'Review executive summary',                       actionPanel: 'agentic-brief-card',  actionLabel: 'Open' },
  { id: 'rv-agt-sources',  text: 'Review sources and confidence flags',            actionPanel: 'agentic-brief-card',  actionLabel: 'Open' },
  { id: 'rv-agt-ridian',   text: 'Review Ridian opportunities and next actions',   actionPanel: 'agentic-brief-card',  actionLabel: 'Open' },
  { id: 'rv-agt-upload',   text: 'Upload brief to Google Drive if desired',        actionPanel: 'actions-card',        actionLabel: 'Open' },
  { id: 'rv-agt-email',    text: 'Email brief to yourself if desired',             actionPanel: 'agentic-brief-card',  actionLabel: 'Open' },
];

const REVIEW_CHECKLIST_NOTEBOOKLM = [
  { id: 'rv-nlm-package',  text: 'Review the NotebookLM package',                  actionPanel: 'notebooklm-package-card', actionLabel: 'Open' },
  { id: 'rv-nlm-copy',     text: 'Copy the Audio Overview prompt into NotebookLM', actionPanel: 'notebooklm-package-card', actionLabel: 'Open' },
  { id: 'rv-nlm-upload',   text: 'Upload package to Google Drive if desired',      actionPanel: 'actions-card',            actionLabel: 'Open' },
  { id: 'rv-nlm-email',    text: 'Email package to yourself if desired',           actionPanel: 'notebooklm-package-card', actionLabel: 'Open' },
];

/* ============================================================ */
/*                          DOM REFS                             */
/* ============================================================ */

const els = {
  // sidebar
  sidebarNewWorkflowBtn: document.getElementById('sidebar-new-workflow-btn'),
  sidebarModeBusiness: document.getElementById('sidebar-mode-business'),
  sidebarModeSocial: document.getElementById('sidebar-mode-social'),
  sidebarModeAgentic: document.getElementById('sidebar-mode-agentic'),
  sidebarModeNotebooklm: document.getElementById('sidebar-mode-notebooklm'),
  sidebarOutputs: document.getElementById('sidebar-outputs'),
  sidebarOutputsList: document.getElementById('sidebar-outputs-list'),
  sidebarRunsList: document.getElementById('sidebar-runs-list'),
  sidebarRunsEmptyState: document.getElementById('sidebar-runs-empty-state'),
  sidebarRunsSearch: document.getElementById('sidebar-runs-search'),
  sidebarRunsShowMore: document.getElementById('sidebar-runs-show-more'),
  sidebarHiddenToggle: document.getElementById('sidebar-hidden-toggle'),
  sidebarHiddenList: document.getElementById('sidebar-hidden-list'),
  sidebarDashboardBtn: document.getElementById('sidebar-dashboard-btn'),
  sidebarSettingsBtn: document.getElementById('sidebar-settings-btn'),
  sidebarTipsBtn: document.getElementById('sidebar-tips-btn'),
  tipsModal: document.getElementById('tips-modal'),
  tipsCloseBtn: document.getElementById('tips-close-btn'),
  tipsDoneBtn: document.getElementById('tips-done-btn'),
  welcomeTip: document.getElementById('welcome-tip'),
  welcomeTipDismiss: document.getElementById('welcome-tip-dismiss'),

  // workspace header
  workspaceTitle: document.getElementById('workspace-title'),
  workspaceSubtitle: document.getElementById('workspace-subtitle'),
  workspaceBackBtn: document.getElementById('workspace-back-btn'),
  backendPill: document.getElementById('backend-pill'),
  backendLabel: document.getElementById('backend-pill-label'),
  googlePill: document.getElementById('google-pill'),
  googlePillLabel: document.getElementById('google-pill-label'),

  // banners
  backendDownBanner: document.getElementById('backend-down-banner'),
  openaiMissingBanner: document.getElementById('openai-missing-banner'),

  // views
  viewWelcome: document.getElementById('view-welcome'),
  viewInputBusiness: document.getElementById('view-input-business'),
  viewInputSocial: document.getElementById('view-input-social'),
  viewInputAgentic: document.getElementById('view-input-agentic'),
  viewInputNotebooklm: document.getElementById('view-input-notebooklm'),
  viewRun: document.getElementById('view-run'),

  // status / error
  status: document.getElementById('status-region'),
  statusSub: document.getElementById('status-sub'),
  elapsed: document.getElementById('elapsed'),
  errorRegion: document.getElementById('error-region'),
  errorMessage: document.getElementById('error-message'),

  // business form
  taskInput: document.getElementById('task-input'),
  runBtn: document.getElementById('run-btn'),
  clearBtn: document.getElementById('clear-btn'),
  exampleBtn: document.getElementById('example-btn'),

  // social form
  socialChannel: document.getElementById('social-channel'),
  socialStartingPoint: document.getElementById('social-starting-point'),
  socialContentFormat: document.getElementById('social-content-format'),
  socialGoal: document.getElementById('social-goal'),
  socialOutputDepth: document.getElementById('social-output-depth'),
  socialMediaNotes: document.getElementById('social-media-notes'),
  socialTopicNotes: document.getElementById('social-topic-notes'),
  socialRunBtn: document.getElementById('social-run-btn'),
  socialClearBtn: document.getElementById('social-clear-btn'),
  thumbnailFileInput: document.getElementById('thumbnail-file-input'),
  thumbnailSelectBtn: document.getElementById('thumbnail-select-btn'),
  thumbnailFilename: document.getElementById('thumbnail-filename'),
  thumbnailClearBtn: document.getElementById('thumbnail-clear-btn'),

  // agentic advances form
  agenticTimeWindow: document.getElementById('agentic-time-window'),
  agenticOutputDepth: document.getElementById('agentic-output-depth'),
  agenticTopicFocus: document.getElementById('agentic-topic-focus'),
  agenticRunBtn: document.getElementById('agentic-run-btn'),
  agenticClearBtn: document.getElementById('agentic-clear-btn'),
  agenticSendEmailBtn: document.getElementById('agentic-send-email-btn'),
  agenticSendEmailStatus: document.getElementById('agentic-send-email-status'),

  // notebooklm form
  notebooklmSubject: document.getElementById('notebooklm-subject'),
  notebooklmPurpose: document.getElementById('notebooklm-purpose'),
  notebooklmAudience: document.getElementById('notebooklm-audience'),
  notebooklmOutputType: document.getElementById('notebooklm-output-type'),
  notebooklmNotes: document.getElementById('notebooklm-notes'),
  notebooklmRunBtn: document.getElementById('notebooklm-run-btn'),
  notebooklmClearBtn: document.getElementById('notebooklm-clear-btn'),
  notebooklmSendEmailBtn: document.getElementById('notebooklm-send-email-btn'),
  notebooklmSendEmailStatus: document.getElementById('notebooklm-send-email-status'),

  // prompt library containers
  promptsTabsBusiness: document.querySelector('#view-input-business .prompts-tabs'),
  promptsPanelsBusiness: document.querySelector('#view-input-business .prompts-panels'),
  socialPromptsTabs: document.getElementById('social-prompts-tabs'),
  socialPromptsPanels: document.getElementById('social-prompts-panels'),

  // run view
  runSummary: document.getElementById('run-summary'),
  resultPanelArea: document.getElementById('result-panel-area'),
  resultsBusiness: document.getElementById('results-business'),
  resultsSocial: document.getElementById('results-social'),
  resultsAgentic: document.getElementById('results-agentic'),
  resultsNotebooklm: document.getElementById('results-notebooklm'),

  // actions card
  actionsStatus: document.getElementById('actions-status'),
  actionOpenFolder: document.getElementById('action-open-folder'),
  actionCopyFolder: document.getElementById('action-copy-folder'),
  actionExportZip: document.getElementById('action-export-zip'),
  actionUploadDrive: document.getElementById('action-upload-drive'),
  actionDriveLink: document.getElementById('action-drive-link'),
  driveSuccessCard: document.getElementById('drive-success-card'),
  driveSuccessCount: document.getElementById('drive-success-count'),
  driveSuccessPath: document.getElementById('drive-success-path'),
  driveSuccessCopy: document.getElementById('drive-success-copy'),
  driveSuccessCopyStatus: document.getElementById('drive-success-copy-status'),

  // email
  sendEmailBtn: document.getElementById('send-email-btn'),
  sendEmailStatus: document.getElementById('send-email-status'),

  // settings modal
  settingsModal: document.getElementById('settings-modal'),
  settingsForm: document.getElementById('settings-form'),
  settingsCloseBtn: document.getElementById('settings-close-btn'),
  settingsCancelBtn: document.getElementById('settings-cancel-btn'),
  settingsSaveBtn: document.getElementById('settings-save-btn'),
  settingsTestEmailBtn: document.getElementById('settings-test-email-btn'),
  settingsStatus: document.getElementById('settings-status'),
  settingsPasswordHint: document.getElementById('settings-password-hint'),
  settingsAnthropicKeyHint: document.getElementById('settings-anthropic-key-hint'),
  settingsQboSecretHint: document.getElementById('settings-qbo-secret-hint'),
  settingsTwilioTokenHint: document.getElementById('settings-twilio-token-hint'),
  settingsOpenaiKeyHint: document.getElementById('settings-openai-key-hint'),
  settingsOutputsPath: document.getElementById('settings-outputs-path'),
  googleConnectBtn: document.getElementById('google-connect-btn'),
  googleDisconnectBtn: document.getElementById('google-disconnect-btn'),
  googleStatusLabel: document.getElementById('google-status-label'),
};

/* ============================================================ */
/*                            STATE                              */
/* ============================================================ */

let currentMode = 'business';        // 'business' | 'social'
let currentView = 'welcome';         // 'welcome' | 'input' | 'run'
let currentResult = null;
let currentResultTabs = [];          // [{label, panel}, ...] for the active mode
let currentRunMeta = null;           // {channel, starting_point, ...} for social
let cachedSettings = null;
let recentRuns = [];                 // [{artifact_folder, name, workflow, channel, mtime_iso}]
let activeRunFolder = null;          // string — which sidebar run is highlighted
let hiddenRuns = [];                 // [{artifact_folder, name, workflow, channel, mtime_iso}]
let hiddenRunsExpanded = false;      // disclosure state for the hidden section
let recentRunsSearch = '';           // current filter text for Recent runs
let runsFilter = 'all';             // 'all' | 'pinned' | 'business' | 'social'
let runsExpanded = false;           // false = show RUNS_PAGE_SIZE; true = show all
const RUNS_PAGE_SIZE = 10;
let thumbnailData = null;           // { name, dataUri } or null
const THUMBNAIL_MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/* ============================================================ */
/*                          HELPERS                              */
/* ============================================================ */

const show = (el) => el && el.classList.remove('hidden');
const hide = (el) => el && el.classList.add('hidden');

function escapeHtml(s) {
  return (s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function debugLog(...args) {
  // eslint-disable-next-line no-console
  console.log('[ridian]', ...args);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }
}

function fmtDateShort(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch (_) {
    return iso;
  }
}

function prettifyRunName(name) {
  // "20260524-141337_open-gulf-tiktok-7-day..." -> "open gulf tiktok 7 day..."
  const idx = name.indexOf('_');
  const tail = idx >= 0 ? name.slice(idx + 1) : name;
  return tail.replace(/-/g, ' ');
}

/* ============================================================ */
/*                  MINIMAL MARKDOWN -> HTML                     */
/* ============================================================ */

function inlineMd(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
  return s;
}

function renderMarkdown(md) {
  const lines = (md || '').replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  const flushP = (buf) => {
    const text = buf.join(' ').trim();
    if (text) out.push(`<p>${inlineMd(text)}</p>`);
  };
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*$/.test(line)) { i++; continue; }
    if (/^\s*---+\s*$/.test(line)) { out.push('<hr />'); i++; continue; }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) { out.push(`<h${h[1].length}>${inlineMd(h[2].trim())}</h${h[1].length}>`); i++; continue; }
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++;
      }
      out.push('<ul>' + items.map((it) => `<li>${inlineMd(it)}</li>`).join('') + '</ul>');
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++;
      }
      out.push('<ol>' + items.map((it) => `<li>${inlineMd(it)}</li>`).join('') + '</ol>');
      continue;
    }
    const buf = [];
    while (i < lines.length && !/^\s*$/.test(lines[i]) && !/^(#{1,4})\s+/.test(lines[i]) && !/^\s*[-*]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) && !/^\s*---+\s*$/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    flushP(buf);
  }
  return out.join('\n');
}

/* ============================================================ */
/*                    WORKSPACE STATE MACHINE                    */
/* ============================================================ */

function setWorkspaceView(view) {
  // 'welcome' | 'input' | 'run'
  currentView = view;
  hide(els.viewWelcome);
  hide(els.viewInputBusiness);
  hide(els.viewInputSocial);
  hide(els.viewInputAgentic);
  hide(els.viewInputNotebooklm);
  hide(els.viewRun);
  hide(els.status);
  hide(els.errorRegion);
  if (view === 'welcome') {
    show(els.viewWelcome);
    updateWorkspaceHeader('Ridian Operator', '');
    // The Operator is the home; legacy dashboard data is not loaded here.
    // Defensive: never let a missing element / typo in the v1.5 context
    // strip code throw out of setWorkspaceView. If this raised, the
    // single-pane class toggle (further down) would not run, leaving the
    // sidebar half-mounted + the workspace collapsed.
    try { loadOperatorContextStrip(); } catch (_) {}
  } else if (view === 'input') {
    if (currentMode === 'social') {
      show(els.viewInputSocial);
      updateWorkspaceHeader('Social Media Production', 'Configure your brief, then run the social workflow.');
    } else if (currentMode === 'agentic') {
      show(els.viewInputAgentic);
      updateWorkspaceHeader('Agentic Advances Brief', 'Pick a time window and depth, then run the brief.');
    } else if (currentMode === 'notebooklm') {
      show(els.viewInputNotebooklm);
      updateWorkspaceHeader('NotebookLM Builder', 'Pick a subject, purpose, and audience, then build the package.');
    } else {
      show(els.viewInputBusiness);
      updateWorkspaceHeader('Business Workflow', 'Describe a task, then run the workflow.');
    }
  } else if (view === 'run') {
    show(els.viewRun);
    // header updated by updateRunSummary
  }
  hide(els.sidebarOutputs); // shown only inside 'run'
  if (view === 'run') show(els.sidebarOutputs);

  // Back arrow appears on every non-welcome view.
  if (els.workspaceBackBtn) {
    els.workspaceBackBtn.classList.toggle('hidden', view === 'welcome');
  }
  // Dashboard sidebar button highlights when on Dashboard (welcome view).
  if (els.sidebarDashboardBtn) {
    els.sidebarDashboardBtn.classList.toggle('is-active', view === 'welcome');
  }
  // Welcome tip is visible only on Welcome (and only if not dismissed).
  refreshWelcomeTip();

  // v1.5 single-pane: the operator (welcome) view is sidebar-less; the
  // legacy workflow views (input / run) keep the sidebar so the mode +
  // outputs + recent-runs nav stay reachable inside that flow.
  const shell = document.getElementById('app-shell');
  if (shell) shell.classList.toggle('single-pane', view === 'welcome');
}

function updateWorkspaceHeader(title, subtitle) {
  if (els.workspaceTitle) els.workspaceTitle.textContent = title || '';
  if (els.workspaceSubtitle) els.workspaceSubtitle.textContent = subtitle || '';
}

function setMode(mode) {
  currentMode = mode;
  els.sidebarModeBusiness && els.sidebarModeBusiness.classList.toggle('is-active', mode === 'business');
  els.sidebarModeSocial && els.sidebarModeSocial.classList.toggle('is-active', mode === 'social');
  els.sidebarModeAgentic && els.sidebarModeAgentic.classList.toggle('is-active', mode === 'agentic');
  els.sidebarModeNotebooklm && els.sidebarModeNotebooklm.classList.toggle('is-active', mode === 'notebooklm');
}

// First-launch welcome tip. Hidden once dismissed; the localStorage flag
// keeps it gone across app restarts. Visible only inside the Welcome view.
const WELCOME_TIP_KEY = 'ridian.welcomeTipDismissed';

function refreshWelcomeTip() {
  if (!els.welcomeTip) return;
  let dismissed = false;
  try { dismissed = window.localStorage.getItem(WELCOME_TIP_KEY) === 'true'; } catch (_) {}
  if (dismissed || currentView !== 'welcome') {
    els.welcomeTip.classList.add('hidden');
  } else {
    els.welcomeTip.classList.remove('hidden');
  }
}

function dismissWelcomeTip() {
  try { window.localStorage.setItem(WELCOME_TIP_KEY, 'true'); } catch (_) {}
  if (els.welcomeTip) els.welcomeTip.classList.add('hidden');
}

// Returns true if the active input form has user-typed draft text we
// should warn about before navigating away. Dropdown state doesn't count
// (they're always set), only the freeform textareas.
function hasUnsavedFormText() {
  if (currentView !== 'input') return false;
  if (currentMode === 'business') {
    return !!(els.taskInput && els.taskInput.value.trim());
  }
  if (currentMode === 'social') {
    const a = els.socialTopicNotes && els.socialTopicNotes.value.trim();
    const b = els.socialMediaNotes && els.socialMediaNotes.value.trim();
    return !!(a || b);
  }
  return false;
}

function goBackToWelcome() {
  if (currentView === 'welcome') return;
  audioStop();
  if (hasUnsavedFormText()) {
    const ok = window.confirm(
      'Return to the welcome screen? Your current unsaved form text will remain available if you come back during this session.'
    );
    if (!ok) return;
  }
  // Don't touch form values, recent runs, or generated outputs — the user
  // can navigate forward again and pick up where they left off.
  setWorkspaceView('welcome');
}

/* ============================================================ */
/*                  SIDEBAR — RECENT RUNS                        */
/* ============================================================ */

async function loadRecentRunsFromBackend() {
  try {
    const [recentRes, hiddenRes] = await Promise.all([
      fetch(`${BACKEND}/projects/recent?limit=30`),
      fetch(`${BACKEND}/projects/hidden`),
    ]);
    if (recentRes.ok) {
      const data = await recentRes.json();
      recentRuns = data.projects || [];
    } else {
      recentRuns = [];
    }
    if (hiddenRes.ok) {
      const data = await hiddenRes.json();
      hiddenRuns = data.projects || [];
    } else {
      hiddenRuns = [];
    }
    renderRecentRuns();
    renderHiddenRuns();
  } catch (err) {
    debugLog('projects.recent.failed', { error: err && err.message });
    recentRuns = [];
    hiddenRuns = [];
    renderRecentRuns();
    renderHiddenRuns();
  }
}

function _runMatchesSearch(run, query) {
  if (!query) return true;
  const haystack = [
    run.name || '',
    run.channel || '',
    run.workflow || '',
  ].join(' ').toLowerCase();
  return haystack.includes(query);
}

function _setEmptyStateHtml(html) {
  if (!els.sidebarRunsEmptyState) return;
  if (!html) {
    els.sidebarRunsEmptyState.innerHTML = '';
    hide(els.sidebarRunsEmptyState);
    return;
  }
  els.sidebarRunsEmptyState.innerHTML = html;
  show(els.sidebarRunsEmptyState);
}

function _renderEmptyState({ kind, query }) {
  // kind: 'no-runs' | 'all-hidden' | 'no-match'
  let html = '';
  if (kind === 'no-runs') {
    html = `
      No runs yet.<br />
      Pick <strong>Business Workflow</strong> or <strong>Social Media Production</strong>
      above, write a task or click a suggested prompt, then <strong>Run</strong>.
    `;
  } else if (kind === 'all-hidden') {
    html = `
      All your runs are hidden.
      <button type="button" class="sidebar-empty-action" data-empty-action="expand-hidden">Show hidden runs</button>
      below, or start a <button type="button" class="sidebar-empty-action" data-empty-action="new-workflow">new workflow</button>.
    `;
  } else if (kind === 'no-match') {
    const safe = (query || '').replace(/[<>&"']/g, '');
    html = `
      No runs match <strong>"${escapeHtml(safe)}"</strong>.
      Try different keywords or
      <button type="button" class="sidebar-empty-action" data-empty-action="clear-search">clear the search</button>.
    `;
  }
  _setEmptyStateHtml(html);

  if (els.sidebarRunsEmptyState) {
    els.sidebarRunsEmptyState.querySelectorAll('[data-empty-action]').forEach((btn) => {
      const action = btn.getAttribute('data-empty-action');
      btn.addEventListener('click', () => {
        if (action === 'clear-search') {
          if (els.sidebarRunsSearch) els.sidebarRunsSearch.value = '';
          recentRunsSearch = '';
          renderRecentRuns();
        } else if (action === 'expand-hidden') {
          if (!hiddenRunsExpanded) toggleHiddenRunsList();
        } else if (action === 'new-workflow') {
          startNewWorkflow(currentMode);
        }
      });
    });
  }
}

function _applyRunsFilter(runs) {
  if (runsFilter === 'pinned') return runs.filter((r) => r.pinned);
  if (runsFilter === 'business') {
    // "Business" filter excludes social / agentic / notebooklm — pure business runs only.
    return runs.filter((r) =>
      r.workflow !== 'social' && r.workflow !== 'agentic' && r.workflow !== 'notebooklm'
    );
  }
  if (runsFilter === 'social') return runs.filter((r) => r.workflow === 'social');
  if (runsFilter === 'agentic') return runs.filter((r) => r.workflow === 'agentic');
  if (runsFilter === 'notebooklm') return runs.filter((r) => r.workflow === 'notebooklm');
  return runs; // 'all'
}

function _buildRunLi(run) {
  const li = document.createElement('li');
  li.className = 'sidebar-run-li';
  if (run.pinned) li.classList.add('is-pinned');

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sidebar-list-item';
  if (run.artifact_folder === activeRunFolder) btn.classList.add('is-active');
  btn.setAttribute('data-folder', run.artifact_folder);
  let labelChannel;
  if (run.workflow === 'social') labelChannel = run.channel || 'Custom';
  else if (run.workflow === 'agentic') labelChannel = 'Agentic Brief';
  else if (run.workflow === 'notebooklm') labelChannel = 'NotebookLM';
  else if (run.workflow === 'operator') labelChannel = 'Operator';
  else labelChannel = 'Business';
  const title = prettifyRunName(run.name);
  btn.innerHTML = `
    <span class="sidebar-run-title">${escapeHtml(title)}</span>
    <span class="sidebar-run-meta">${escapeHtml(labelChannel)} · ${escapeHtml(fmtDateShort(run.mtime_iso))}</span>
  `;
  btn.addEventListener('click', () => openProjectFromSidebar(run));

  const actions = document.createElement('span');
  actions.className = 'sidebar-run-actions';

  const pinBtn = document.createElement('button');
  pinBtn.type = 'button';
  pinBtn.className = 'sidebar-pin-btn';
  pinBtn.setAttribute(
    'aria-label',
    run.pinned ? `Unpin ${title}` : `Pin ${title} to top`
  );
  pinBtn.setAttribute('title', run.pinned ? 'Unpin from top' : 'Pin to top');
  pinBtn.textContent = run.pinned ? '★' : '☆';
  pinBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (run.pinned) unpinRun(run);
    else pinRun(run);
  });

  const hideBtn = document.createElement('button');
  hideBtn.type = 'button';
  hideBtn.className = 'sidebar-hide-btn';
  hideBtn.setAttribute('aria-label', `Hide ${title} from sidebar`);
  hideBtn.setAttribute('title', 'Hide from sidebar');
  hideBtn.textContent = '×';
  hideBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    hideRunFromSidebar(run);
  });

  actions.appendChild(pinBtn);
  actions.appendChild(hideBtn);
  li.appendChild(btn);
  li.appendChild(actions);
  return li;
}

function _addGroupLabel(container, text) {
  const div = document.createElement('li');
  div.className = 'sidebar-pinned-divider';
  div.setAttribute('aria-hidden', 'true');
  div.textContent = text;
  container.appendChild(div);
}

function renderRecentRuns() {
  if (!els.sidebarRunsList) return;
  els.sidebarRunsList.innerHTML = '';

  // Update filter chip active state
  document.querySelectorAll('[data-runs-filter]').forEach((chip) => {
    chip.classList.toggle('is-active', chip.getAttribute('data-runs-filter') === runsFilter);
  });

  if (!recentRuns.length) {
    if (hiddenRuns.length > 0) {
      _renderEmptyState({ kind: 'all-hidden' });
    } else {
      _renderEmptyState({ kind: 'no-runs' });
    }
    if (els.sidebarRunsShowMore) hide(els.sidebarRunsShowMore);
    return;
  }

  const q = (recentRunsSearch || '').trim().toLowerCase();
  let filtered = recentRuns.filter((r) => _runMatchesSearch(r, q));
  filtered = _applyRunsFilter(filtered);

  if (!filtered.length) {
    _renderEmptyState({ kind: 'no-match', query: recentRunsSearch || runsFilter });
    if (els.sidebarRunsShowMore) hide(els.sidebarRunsShowMore);
    return;
  }
  _setEmptyStateHtml('');

  // Separate pinned from unpinned
  const pinned = filtered.filter((r) => r.pinned);
  const unpinned = filtered.filter((r) => !r.pinned);

  // Pinned always visible
  if (pinned.length && unpinned.length) _addGroupLabel(els.sidebarRunsList, 'Pinned');
  pinned.forEach((run) => els.sidebarRunsList.appendChild(_buildRunLi(run)));

  // Recent (unpinned) — paginate
  if (unpinned.length && pinned.length) _addGroupLabel(els.sidebarRunsList, 'Recent');
  const limit = runsExpanded ? unpinned.length : RUNS_PAGE_SIZE;
  const visible = unpinned.slice(0, limit);
  const hasMore = unpinned.length > limit;
  visible.forEach((run) => els.sidebarRunsList.appendChild(_buildRunLi(run)));

  // Show more / Show less
  if (els.sidebarRunsShowMore) {
    if (hasMore || runsExpanded) {
      show(els.sidebarRunsShowMore);
      if (runsExpanded) {
        els.sidebarRunsShowMore.textContent = 'Show less';
      } else {
        els.sidebarRunsShowMore.textContent = `Show ${unpinned.length - limit} more`;
      }
    } else {
      hide(els.sidebarRunsShowMore);
    }
  }
}

function renderHiddenRuns() {
  if (!els.sidebarHiddenToggle || !els.sidebarHiddenList) return;
  const count = hiddenRuns.length;

  if (count === 0) {
    hide(els.sidebarHiddenToggle);
    hide(els.sidebarHiddenList);
    hiddenRunsExpanded = false;
    els.sidebarHiddenToggle.setAttribute('aria-expanded', 'false');
    return;
  }

  show(els.sidebarHiddenToggle);
  els.sidebarHiddenToggle.textContent =
    (hiddenRunsExpanded ? 'Hide list (' : 'Show hidden runs (') + count + ')';
  els.sidebarHiddenToggle.setAttribute('aria-expanded', hiddenRunsExpanded ? 'true' : 'false');

  if (!hiddenRunsExpanded) {
    hide(els.sidebarHiddenList);
    return;
  }
  show(els.sidebarHiddenList);

  els.sidebarHiddenList.innerHTML = '';
  hiddenRuns.forEach((run) => {
    const li = document.createElement('li');
    li.className = 'sidebar-hidden-item';
    const labelChannel = run.workflow === 'social' ? (run.channel || 'Custom') : 'Business';
    const title = prettifyRunName(run.name);
    li.innerHTML = `
      <span class="sidebar-hidden-item-text">
        <span class="sidebar-hidden-item-title">${escapeHtml(title)}</span>
        <span class="sidebar-hidden-item-meta">${escapeHtml(labelChannel)} · ${escapeHtml(fmtDateShort(run.mtime_iso))}</span>
      </span>
    `;
    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'sidebar-restore-btn';
    restoreBtn.textContent = 'Restore';
    restoreBtn.setAttribute('aria-label', `Restore ${title} to the sidebar`);
    restoreBtn.addEventListener('click', () => restoreRunToSidebar(run));
    li.appendChild(restoreBtn);
    els.sidebarHiddenList.appendChild(li);
  });
}

function toggleHiddenRunsList() {
  hiddenRunsExpanded = !hiddenRunsExpanded;
  renderHiddenRuns();
}

async function hideRunFromSidebar(run) {
  if (!run || !run.artifact_folder) return;
  debugLog('projects.hide.start', { folder: run.artifact_folder });
  // Optimistic UI: move from recent to hidden immediately, then sync.
  recentRuns = recentRuns.filter((r) => r.artifact_folder !== run.artifact_folder);
  hiddenRuns = [run, ...hiddenRuns.filter((r) => r.artifact_folder !== run.artifact_folder)];
  if (activeRunFolder === run.artifact_folder) activeRunFolder = null;
  renderRecentRuns();
  renderHiddenRuns();

  try {
    const res = await fetch(`${BACKEND}/projects/hide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    debugLog('projects.hide.ok', { folder: run.artifact_folder });
  } catch (err) {
    debugLog('projects.hide.failed', { error: err && err.message });
    // Roll back optimistic move
    await loadRecentRunsFromBackend();
  }
}

function _resortRecentRuns() {
  // Mirror the backend ordering: pinned first, then newest mtime first.
  recentRuns.sort((a, b) => (b.mtime_iso || '').localeCompare(a.mtime_iso || ''));
  recentRuns.sort((a, b) => (a.pinned ? 0 : 1) - (b.pinned ? 0 : 1));
}

async function pinRun(run) {
  if (!run || !run.artifact_folder) return;
  debugLog('projects.pin.start', { folder: run.artifact_folder });
  // Optimistic: flip the flag locally + resort + render
  const target = recentRuns.find((r) => r.artifact_folder === run.artifact_folder);
  if (target) target.pinned = true;
  // If it was hidden somehow, drop from hidden too (mutual exclusion).
  hiddenRuns = hiddenRuns.filter((r) => r.artifact_folder !== run.artifact_folder);
  _resortRecentRuns();
  renderRecentRuns();
  renderHiddenRuns();
  try {
    const res = await fetch(`${BACKEND}/projects/pin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    debugLog('projects.pin.ok', { folder: run.artifact_folder });
  } catch (err) {
    debugLog('projects.pin.failed', { error: err && err.message });
    await loadRecentRunsFromBackend();
  }
}

async function unpinRun(run) {
  if (!run || !run.artifact_folder) return;
  debugLog('projects.unpin.start', { folder: run.artifact_folder });
  const target = recentRuns.find((r) => r.artifact_folder === run.artifact_folder);
  if (target) target.pinned = false;
  _resortRecentRuns();
  renderRecentRuns();
  try {
    const res = await fetch(`${BACKEND}/projects/unpin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    debugLog('projects.unpin.ok', { folder: run.artifact_folder });
  } catch (err) {
    debugLog('projects.unpin.failed', { error: err && err.message });
    await loadRecentRunsFromBackend();
  }
}

async function restoreRunToSidebar(run) {
  if (!run || !run.artifact_folder) return;
  debugLog('projects.unhide.start', { folder: run.artifact_folder });
  // Optimistic UI
  hiddenRuns = hiddenRuns.filter((r) => r.artifact_folder !== run.artifact_folder);
  recentRuns = [run, ...recentRuns.filter((r) => r.artifact_folder !== run.artifact_folder)];
  // Keep order roughly by mtime
  recentRuns.sort((a, b) => (b.mtime_iso || '').localeCompare(a.mtime_iso || ''));
  renderRecentRuns();
  renderHiddenRuns();

  try {
    const res = await fetch(`${BACKEND}/projects/unhide`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    debugLog('projects.unhide.ok', { folder: run.artifact_folder });
  } catch (err) {
    debugLog('projects.unhide.failed', { error: err && err.message });
    await loadRecentRunsFromBackend();
  }
}

function recordRecentRunFromResult(result, mode) {
  // Called after a fresh workflow completes so the new run appears immediately.
  if (!result || !result.artifact_folder) return;
  const name = result.artifact_folder.split(/[\\/]/).pop() || result.artifact_folder;
  const channel = mode === 'social' ? (currentRunMeta && currentRunMeta.channel) || '' : '';
  const newItem = {
    artifact_folder: result.artifact_folder,
    name,
    workflow: mode,
    channel,
    mtime_iso: new Date().toISOString(),
  };
  // Replace or prepend
  recentRuns = recentRuns.filter((r) => r.artifact_folder !== result.artifact_folder);
  recentRuns.unshift(newItem);
  activeRunFolder = result.artifact_folder;
  renderRecentRuns();
}

async function openProjectFromSidebar(run) {
  if (backendUp === false) {
    showError('Backend is not running. Start the FastAPI server first.');
    return;
  }
  try {
    const url = `${BACKEND}/projects/load?artifact_folder=${encodeURIComponent(run.artifact_folder)}`;
    const res = await fetch(url);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    const data = await res.json();
    // Operator runs rehydrate into the Operator panel — read operation_log.json
    // from disk, restore operatorState, re-render the timeline + artifacts, and
    // wire the audio player. No prompt-wrapper card UI.
    if (data.workflow === 'operator') {
      activeRunFolder = data.artifact_folder;
      renderRecentRuns();
      await loadOperatorRun({ artifact_folder: data.artifact_folder, name: data.name });
      return;
    }
    let mode = 'business';
    if (data.workflow === 'social') mode = 'social';
    else if (data.workflow === 'agentic') mode = 'agentic';
    else if (data.workflow === 'notebooklm') mode = 'notebooklm';
    setMode(mode);
    activeRunFolder = data.artifact_folder;
    if (mode === 'social') currentRunMeta = parseSocialTaskMeta(data.task || '');
    else if (mode === 'agentic') currentRunMeta = parseAgenticTaskMeta(data.task || '');
    else if (mode === 'notebooklm') currentRunMeta = parseNotebookLMTaskMeta(data.task || '');
    else currentRunMeta = null;
    if (mode === 'social') renderSocialResults(data);
    else if (mode === 'agentic') renderAgenticResults(data);
    else if (mode === 'notebooklm') renderNotebookLMResults(data);
    else renderResults(data);
    renderRecentRuns(); // refresh active highlight
    debugLog('project.loaded', { folder: data.artifact_folder, workflow: data.workflow });
  } catch (err) {
    showError(err && err.message ? err.message : String(err));
  }
}

function parseSocialTaskMeta(taskText) {
  // task.txt for social workflows starts with: Channel: ... / Starting point: ... etc.
  const meta = { channel: '', starting_point: '', content_format: '', goal: '', output_depth: '', topic_notes: '' };
  const lines = (taskText || '').split(/\r?\n/);
  for (const line of lines) {
    const m = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].trim().toLowerCase().replace(/\s+/g, '_');
    if (key in meta) meta[key] = m[2].trim();
  }
  // Topic notes might be after a "Topic notes:" header on its own line.
  const tIdx = taskText.indexOf('Topic notes:');
  if (tIdx >= 0) {
    meta.topic_notes = taskText.slice(tIdx + 'Topic notes:'.length).trim();
  }
  return meta;
}

function parseAgenticTaskMeta(taskText) {
  const meta = { time_window: '', output_depth: '', topic_focus: '' };
  const lines = (taskText || '').split(/\r?\n/);
  for (const line of lines) {
    const m = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].trim().toLowerCase().replace(/\s+/g, '_');
    if (key in meta) meta[key] = m[2].trim();
  }
  const fIdx = taskText.indexOf('Topic focus');
  if (fIdx >= 0) {
    const after = taskText.slice(fIdx);
    const nl = after.indexOf('\n');
    if (nl >= 0) {
      meta.topic_focus = after.slice(nl + 1).split('\n\n')[0].trim();
    }
  }
  return meta;
}

function parseNotebookLMTaskMeta(taskText) {
  const meta = { subject: '', purpose: '', audience: '', output_type: '' };
  const lines = (taskText || '').split(/\r?\n/);
  for (const line of lines) {
    const m = /^([A-Za-z ]+):\s*(.*)$/.exec(line);
    if (!m) continue;
    const key = m[1].trim().toLowerCase().replace(/\s+/g, '_');
    if (key in meta) meta[key] = m[2].trim();
  }
  return meta;
}

/* ============================================================ */
/*               SIDEBAR — OUTPUT NAV + TAB LOGIC                */
/* ============================================================ */

function _tabsForMode(mode) {
  if (mode === 'social') return TABS_SOCIAL;
  if (mode === 'agentic') return TABS_AGENTIC;
  if (mode === 'notebooklm') return TABS_NOTEBOOKLM;
  return TABS_BUSINESS;
}

function _reviewChecklistForMode(mode) {
  if (mode === 'social') return REVIEW_CHECKLIST_SOCIAL;
  if (mode === 'agentic') return REVIEW_CHECKLIST_AGENTIC;
  if (mode === 'notebooklm') return REVIEW_CHECKLIST_NOTEBOOKLM;
  return REVIEW_CHECKLIST_BUSINESS;
}

function buildSidebarOutputNav(mode) {
  if (!els.sidebarOutputsList) return;
  const items = _tabsForMode(mode);
  currentResultTabs = items;
  els.sidebarOutputsList.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sidebar-list-item';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('data-output-tab', item.panel);
    btn.setAttribute('aria-label', `Show ${item.label}`);
    btn.textContent = item.label;
    btn.addEventListener('click', () => showResultPanel(item.panel));
    li.appendChild(btn);
    els.sidebarOutputsList.appendChild(li);
  });
  renderReviewPublishChecklist(mode);
  showResultPanel('review-publish-card');
}

/* Build the Review & Publish list for the active mode. Resets all
 * checkbox state because a new run is starting. */
function renderReviewPublishChecklist(mode) {
  const list = document.getElementById('review-publish-list');
  if (!list) return;
  const items = _reviewChecklistForMode(mode);
  list.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'review-item';
    li.dataset.itemId = item.id;

    const label = document.createElement('label');
    label.className = 'review-item-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'review-item-check';
    checkbox.id = `${item.id}-check`;
    checkbox.addEventListener('change', () => {
      li.classList.toggle('is-checked', checkbox.checked);
      updateReviewProgress();
    });

    const text = document.createElement('span');
    text.className = 'review-item-text';
    text.textContent = item.text;

    label.appendChild(checkbox);
    label.appendChild(text);
    li.appendChild(label);

    if (item.actionPanel) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost btn-compact review-item-action';
      btn.textContent = item.actionLabel || 'Open';
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        showResultPanel(item.actionPanel);
      });
      li.appendChild(btn);
    }

    list.appendChild(li);
  });
  updateReviewProgress();
}

function updateReviewProgress() {
  const list = document.getElementById('review-publish-list');
  const text = document.getElementById('review-progress-text');
  const fill = document.getElementById('review-progress-fill');
  if (!list || !text || !fill) return;
  const boxes = list.querySelectorAll('.review-item-check');
  const total = boxes.length;
  const done = Array.from(boxes).filter((b) => b.checked).length;
  text.textContent = `${done} of ${total} reviewed`;
  fill.style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
}

function showResultPanel(panelId) {
  if (!currentResultTabs.length) return;
  audioStop();

  const valid = currentResultTabs.some((t) => t.panel === panelId);
  const target = valid ? panelId : currentResultTabs[0].panel;

  currentResultTabs.forEach((tab) => {
    const card = document.querySelector(`[data-result-panel="${tab.panel}"]`);
    if (card) card.classList.toggle('hidden', tab.panel !== target);
  });

  if (els.sidebarOutputsList) {
    els.sidebarOutputsList.querySelectorAll('[data-output-tab]').forEach((p) => {
      const isActive = p.getAttribute('data-output-tab') === target;
      p.classList.toggle('is-active', isActive);
      p.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }

  const backNav = document.getElementById('panel-back-nav');
  if (backNav) {
    if (target === 'review-publish-card') hide(backNav);
    else show(backNav);
  }
}

/* ============================================================ */
/*                          RUN SUMMARY                          */
/* ============================================================ */

function _buildNextActionsHtml(mode) {
  // Contextual next-step chips. Each chip carries a data-next-action that
  // the run-summary click delegate maps to an existing handler. No new
  // model calls, no backend changes — just a friendly nudge toward the
  // most likely next step.
  const chips = [];
  if (mode === 'business') {
    chips.push({ id: 'review-doc', label: 'Review business document' });
    if (googleConnected) chips.push({ id: 'upload-drive', label: 'Upload to Google Drive' });
    chips.push({ id: 'review-email', label: 'Review draft email' });
  } else if (mode === 'agentic') {
    chips.push({ id: 'review-agentic', label: 'Review the brief' });
    chips.push({ id: 'email-agentic', label: 'Email brief to me' });
    if (googleConnected) chips.push({ id: 'upload-drive', label: 'Upload to Google Drive' });
  } else if (mode === 'notebooklm') {
    chips.push({ id: 'review-notebooklm', label: 'Review the package' });
    chips.push({ id: 'email-notebooklm', label: 'Email package to me' });
    if (googleConnected) chips.push({ id: 'upload-drive', label: 'Upload to Google Drive' });
  } else {
    chips.push({ id: 'review-script', label: 'Review the script' });
    chips.push({ id: 'review-caption', label: 'Review the caption' });
    chips.push({ id: 'review-visual', label: 'Review visual production' });
    if (googleConnected) chips.push({ id: 'upload-drive', label: 'Upload to Google Drive' });
  }
  const buttons = chips
    .map(
      (c) =>
        `<button type="button" class="run-next-chip" data-next-action="${c.id}">${escapeHtml(c.label)}</button>`
    )
    .join('');
  return `
    <div class="run-next">
      <span class="run-next-label">Next</span>
      <div class="run-next-chips">${buttons}</div>
    </div>
  `;
}

function _handleNextAction(action) {
  switch (action) {
    case 'review-doc':
      showResultPanel('business-document-card');
      break;
    case 'review-email':
      showResultPanel('draft-email-card');
      break;
    case 'review-script':
      showResultPanel('social-script-card');
      break;
    case 'review-caption':
      showResultPanel('social-caption-card');
      break;
    case 'review-visual':
      showResultPanel('social-visual-production-card');
      break;
    case 'review-agentic':
      showResultPanel('agentic-brief-card');
      break;
    case 'email-agentic':
      showResultPanel('agentic-brief-card');
      sendAgenticEmail();
      break;
    case 'review-notebooklm':
      showResultPanel('notebooklm-package-card');
      break;
    case 'email-notebooklm':
      showResultPanel('notebooklm-package-card');
      sendNotebookLMEmail();
      break;
    case 'upload-drive':
      // Show the Actions panel first so the operator sees the upload status
      // happen, then trigger the same flow the Actions card button does.
      showResultPanel('actions-card');
      uploadArtifactsToDrive();
      break;
    default:
      break;
  }
}

function _runAgainForMode(mode) {
  if (mode === 'social') return runSocialWorkflow();
  if (mode === 'agentic') return runAgenticAdvancesWorkflow();
  if (mode === 'notebooklm') return runNotebookLMWorkflow();
  return runWorkflow();
}

function updateRunSummary(mode, result) {
  if (!els.runSummary) return;
  let html = '';
  const folder = (result && result.artifact_folder) || '';
  if (mode === 'business') {
    const task = (result && result.task) || (els.taskInput && els.taskInput.value) || '';
    const taskPreview = task.slice(0, 360);
    html = `
      <div class="run-summary-head">
        <div class="run-summary-meta">
          <span class="run-summary-eyebrow">Business Workflow</span>
          <h2 class="run-summary-title">${escapeHtml(firstNonEmptyLine(task) || 'Business task')}</h2>
        </div>
        <div class="run-summary-actions">
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-edit">Edit task</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-rerun">Run again</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-new">New workflow</button>
        </div>
      </div>
      ${taskPreview ? `<div class="run-summary-task">${escapeHtml(taskPreview)}${task.length > 360 ? '…' : ''}</div>` : ''}
      ${_buildNextActionsHtml('business')}
      <div class="run-summary-folder">${escapeHtml(folder)}</div>
    `;
    updateWorkspaceHeader('Business Workflow', folderTail(folder));
  } else if (mode === 'agentic') {
    const meta = currentRunMeta || {};
    const badges = [
      meta.time_window && `<span class="run-summary-badge">${escapeHtml(meta.time_window)}</span>`,
      meta.output_depth && `<span class="run-summary-badge">${escapeHtml(meta.output_depth)}</span>`,
    ].filter(Boolean).join('');
    const focusPreview = (meta.topic_focus || '').slice(0, 360);
    html = `
      <div class="run-summary-head">
        <div class="run-summary-meta">
          <span class="run-summary-eyebrow">Agentic Advances Brief</span>
          <h2 class="run-summary-title">${escapeHtml(meta.topic_focus || 'Daily agentic AI brief')}</h2>
          <div class="run-summary-badges">${badges}</div>
        </div>
        <div class="run-summary-actions">
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-edit">Edit brief</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-rerun">Run again</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-new">New workflow</button>
        </div>
      </div>
      ${focusPreview ? `<div class="run-summary-task">${escapeHtml(focusPreview)}${(meta.topic_focus || '').length > 360 ? '…' : ''}</div>` : ''}
      ${_buildNextActionsHtml('agentic')}
      <div class="run-summary-folder">${escapeHtml(folder)}</div>
    `;
    updateWorkspaceHeader('Agentic Advances Brief', folderTail(folder));
  } else if (mode === 'notebooklm') {
    const meta = currentRunMeta || {};
    const badges = [
      meta.purpose && `<span class="run-summary-badge">${escapeHtml(meta.purpose)}</span>`,
      meta.audience && `<span class="run-summary-badge">${escapeHtml(meta.audience)}</span>`,
      meta.output_type && `<span class="run-summary-badge">${escapeHtml(meta.output_type)}</span>`,
    ].filter(Boolean).join('');
    const subjectPreview = (meta.subject || '').slice(0, 360);
    html = `
      <div class="run-summary-head">
        <div class="run-summary-meta">
          <span class="run-summary-eyebrow">NotebookLM Builder</span>
          <h2 class="run-summary-title">${escapeHtml(meta.subject || 'NotebookLM package')}</h2>
          <div class="run-summary-badges">${badges}</div>
        </div>
        <div class="run-summary-actions">
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-edit">Edit package</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-rerun">Run again</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-new">New workflow</button>
        </div>
      </div>
      ${subjectPreview ? `<div class="run-summary-task">${escapeHtml(subjectPreview)}</div>` : ''}
      ${_buildNextActionsHtml('notebooklm')}
      <div class="run-summary-folder">${escapeHtml(folder)}</div>
    `;
    updateWorkspaceHeader('NotebookLM Builder', folderTail(folder));
  } else {
    const meta = currentRunMeta || {};
    const badges = [
      meta.channel && `<span class="run-summary-badge">${escapeHtml(meta.channel)}</span>`,
      meta.starting_point && `<span class="run-summary-badge">${escapeHtml(meta.starting_point)}</span>`,
      meta.content_format && `<span class="run-summary-badge">${escapeHtml(meta.content_format)}</span>`,
      meta.output_depth && `<span class="run-summary-badge">${escapeHtml(meta.output_depth)}</span>`,
      meta.goal && `<span class="run-summary-badge">${escapeHtml(meta.goal)}</span>`,
    ].filter(Boolean).join('');
    const topicPreview = (meta.topic_notes || '').slice(0, 360);
    const imageIndicator = thumbnailData && thumbnailData.name
      ? `<div class="run-summary-image-used">Image used: ${escapeHtml(thumbnailData.name)}</div>`
      : '';
    html = `
      <div class="run-summary-head">
        <div class="run-summary-meta">
          <span class="run-summary-eyebrow">Social Media Production</span>
          <h2 class="run-summary-title">${escapeHtml(meta.channel || 'Social media run')}</h2>
          <div class="run-summary-badges">${badges}</div>
          ${imageIndicator}
        </div>
        <div class="run-summary-actions">
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-edit">Edit task</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-rerun">Run again</button>
          <button type="button" class="btn btn-ghost btn-compact" id="run-summary-new">New workflow</button>
        </div>
      </div>
      ${topicPreview ? `<div class="run-summary-task">${escapeHtml(topicPreview)}${(meta.topic_notes || '').length > 360 ? '…' : ''}</div>` : ''}
      ${_buildNextActionsHtml('social')}
      <div class="run-summary-folder">${escapeHtml(folder)}</div>
    `;
    updateWorkspaceHeader('Social Media Production', meta.channel || folderTail(folder));
  }
  els.runSummary.innerHTML = html;

  const editBtn = document.getElementById('run-summary-edit');
  const rerunBtn = document.getElementById('run-summary-rerun');
  const newBtn = document.getElementById('run-summary-new');
  if (editBtn) editBtn.addEventListener('click', () => setWorkspaceView('input'));
  if (rerunBtn) rerunBtn.addEventListener('click', () => _runAgainForMode(mode));
  if (newBtn) newBtn.addEventListener('click', () => startNewWorkflow(mode));

  // Delegated handler for the next-action chips.
  els.runSummary.querySelectorAll('[data-next-action]').forEach((btn) => {
    btn.addEventListener('click', () => _handleNextAction(btn.getAttribute('data-next-action')));
  });
}

function firstNonEmptyLine(s) {
  return (s || '').split(/\r?\n/).map((x) => x.trim()).find(Boolean) || '';
}

function folderTail(folder) {
  if (!folder) return '';
  const parts = folder.split(/[\\/]/);
  return parts[parts.length - 1] || folder;
}

/* ============================================================ */
/*                    NEW WORKFLOW WIZARD                        */
/* ============================================================ */

const PLATFORM_CHANNEL_MAP = {
  'TikTok': 'Open Gulf TikTok',
  'YouTube': 'Open Gulf YouTube',
  'Instagram': 'Open Gulf Instagram',
  'LinkedIn': 'Open Gulf LinkedIn',
  'X / Twitter': 'Open Gulf X / Twitter',
};

function _cleanPrompt(text) {
  return text
    .replace(/([.?!])\s*\./g, '$1')   // "?." → "?", ".." → ".", "!." → "!"
    .replace(/\.\s*([?!])/g, '$1')     // ".?" → "?"
    .replace(/([.?!])\1+/g, '$1')      // "..." → ".", "??" → "?"
    .replace(/\s{2,}/g, ' ')           // collapse multiple spaces
    .trim();
}

const WIZARD_FIELDS = {
  research: {
    mode: 'business',
    fields: [
      { id: 'market', label: 'What market, business type, or opportunity should we research?', type: 'text', placeholder: 'e.g. AI tutoring for K-12 schools' },
      { id: 'audience', label: 'What location or audience should we focus on?', type: 'text', placeholder: 'e.g. Gulf Coast small businesses' },
      { id: 'decision', label: 'What decision are you trying to make?', type: 'text', placeholder: 'e.g. Should I launch a consulting offer for this market?' },
      { id: 'focus', label: 'Any special focus?', type: 'text', placeholder: 'e.g. pricing models, competitor landscape', optional: true },
    ],
    build(v) {
      let t = `Research practical opportunities for ${v.market || 'this market'}`;
      if (v.audience) t += `, focused on ${v.audience}`;
      t += '.';
      if (v.decision) t += ` The key decision: ${v.decision}`;
      if (v.focus) t += ` Special focus: ${v.focus}`;
      t += ' Summarize the market, pain points, opportunities, recommended next steps, a slide outline, and a draft outreach email.';
      return { task: _cleanPrompt(t) };
    },
  },
  proposal: {
    mode: 'business',
    fields: [
      { id: 'client', label: 'Who is the proposal or document for?', type: 'text', placeholder: 'e.g. Bay Area Chamber of Commerce' },
      { id: 'problem', label: 'What problem or opportunity should it address?', type: 'text', placeholder: 'e.g. They need help using AI to streamline member communications' },
      { id: 'solution', label: 'What service or solution are you proposing?', type: 'text', placeholder: 'e.g. A 3-month AI workflow integration package' },
      { id: 'tone', label: 'What tone should it use?', type: 'select', options: ['Concise', 'Warm', 'Formal', 'Persuasive'] },
    ],
    build(v) {
      let t = `Create a concise client-ready proposal for ${v.client || 'the client'}`;
      if (v.problem) t += ` addressing ${v.problem}`;
      t += '.';
      if (v.solution) t += ` The proposed solution: ${v.solution}`;
      t += ` Tone: ${v.tone || 'concise'}.`;
      t += ' Include context, problem, recommendation, deliverables, timeline, and next steps.';
      return { task: _cleanPrompt(t) };
    },
  },
  email: {
    mode: 'business',
    fields: [
      { id: 'recipient', label: 'Who is the email going to?', type: 'text', placeholder: 'e.g. Sarah Kim, director of partnerships at Gulf Innovations' },
      { id: 'purpose', label: 'What is the purpose of the email?', type: 'text', placeholder: 'e.g. Follow up after our meeting about AI workflow consulting' },
      { id: 'cta', label: 'What should the recipient do next?', type: 'text', placeholder: 'e.g. Schedule a 15-minute call next week' },
      { id: 'tone', label: 'Tone', type: 'select', options: ['Warm', 'Concise', 'Professional', 'Friendly'] },
    ],
    build(v) {
      let t = `Draft a professional outreach or follow-up email to ${v.recipient || 'the recipient'}`;
      if (v.purpose) t += ` about ${v.purpose}`;
      t += '.';
      if (v.cta) t += ` The recipient should: ${v.cta}`;
      t += ` Tone: ${v.tone || 'warm'}.`;
      t += ' Keep it concise, specific, and action-oriented.';
      return { task: _cleanPrompt(t) };
    },
  },
  'social-post': {
    mode: 'social',
    fields: [
      { id: 'platform', label: 'Which platform?', type: 'select', options: ['TikTok', 'YouTube', 'Instagram', 'LinkedIn', 'X / Twitter'] },
      { id: 'topic', label: 'What is the topic or idea?', type: 'text', placeholder: 'e.g. Why educators should treat AI as a thinking partner, not a search box' },
      { id: 'audience', label: 'Who is the audience?', type: 'text', placeholder: 'e.g. Teachers and education professionals' },
      { id: 'goal', label: 'Goal', type: 'select', options: ['Educate', 'Inspire curiosity', 'Build trust', 'Promote a service', 'Grow audience'] },
    ],
    build(v) {
      const channel = PLATFORM_CHANNEL_MAP[v.platform] || 'Open Gulf TikTok';
      const isVideo = ['TikTok', 'YouTube'].includes(v.platform);
      let notes = v.topic || '';
      if (v.audience) notes += (notes ? '. ' : '') + `Audience: ${v.audience}`;
      return {
        social: {
          channel,
          starting_point: 'I have a topic',
          content_format: isVideo ? 'Short-form video' : 'Caption/post only',
          goal: (v.goal || 'Educate').replace('Inspire curiosity', 'Inspire').replace('Build trust', 'Build trust').replace('Promote a service', 'Promote').replace('Grow audience', 'Grow audience'),
          output_depth: 'Quick post package',
          topic_notes: _cleanPrompt(notes),
          media_notes: '',
        },
      };
    },
  },
  'weekly-plan': {
    mode: 'social',
    fields: [
      { id: 'theme', label: 'What is the weekly theme?', type: 'text', placeholder: 'e.g. How AI helps small businesses save 5 hours per week' },
      { id: 'platforms', label: 'Which platforms should be included?', type: 'text', placeholder: 'e.g. TikTok, YouTube, Instagram, LinkedIn, X / Twitter' },
      { id: 'audience', label: 'Who is the audience?', type: 'text', placeholder: 'e.g. Entrepreneurs, educators, and solo professionals' },
      { id: 'goal', label: 'What is the main goal?', type: 'select', options: ['Grow audience', 'Educate', 'Build trust', 'Drive traffic', 'Test ideas'] },
    ],
    build(v) {
      let notes = `Create a 7-day Open Gulf content plan`;
      if (v.theme) notes += ` around the theme: ${v.theme}`;
      notes += '.';
      if (v.platforms) notes += ` Platforms: ${v.platforms}`;
      else notes += ' Platforms: TikTok, YouTube, Instagram, LinkedIn, and X / Twitter.';
      if (v.audience) notes += ` Audience: ${v.audience}`;
      if (v.goal) notes += ` Main goal: ${v.goal.toLowerCase()}`;
      return {
        social: {
          channel: 'Custom',
          starting_point: 'Generate ideas from scratch',
          content_format: 'Content calendar',
          goal: v.goal || 'Grow audience',
          output_depth: 'Weekly content plan',
          topic_notes: _cleanPrompt(notes + '.'),
          media_notes: '',
        },
      };
    },
  },
  repurpose: {
    mode: 'social',
    fields: [
      { id: 'footage', label: 'Describe the footage, photo, or clip.', type: 'textarea', placeholder: 'e.g. A 45-second clip of me explaining how AI helps plan my week, filmed at my desk with natural light' },
      { id: 'platform', label: 'Which platform should this be for?', type: 'select', options: ['TikTok', 'YouTube', 'Instagram', 'LinkedIn', 'X / Twitter'] },
      { id: 'feeling', label: 'What should viewers feel or do after watching?', type: 'text', placeholder: 'e.g. Feel curious enough to try AI tools this week' },
      { id: 'message', label: 'Any important message to include?', type: 'text', placeholder: 'e.g. AI saves me 5 hours a week', optional: true },
    ],
    build(v) {
      const channel = PLATFORM_CHANNEL_MAP[v.platform] || 'Custom';
      let notes = '';
      if (v.feeling) notes += `Viewer takeaway: ${v.feeling}`;
      if (v.message) notes += (notes ? '. ' : '') + `Key message: ${v.message}`;
      return {
        social: {
          channel,
          starting_point: 'I have existing footage or a thumbnail',
          content_format: 'Repurposed clip',
          goal: 'Grow audience',
          output_depth: 'Full production package',
          topic_notes: _cleanPrompt(notes ? notes + '.' : ''),
          media_notes: v.footage || '',
        },
      };
    },
  },
  presentation: {
    mode: 'business',
    fields: [
      { id: 'audience', label: 'Who is the audience?', type: 'text', placeholder: 'e.g. Chamber of Commerce members, small business owners' },
      { id: 'topic', label: 'What is the topic?', type: 'text', placeholder: 'e.g. How to use AI to save 5 hours per week in your business' },
      { id: 'length', label: 'How long is the session?', type: 'text', placeholder: 'e.g. 45 minutes with 15 minutes for Q&A' },
      { id: 'outcome', label: 'What should participants be able to do afterward?', type: 'text', placeholder: 'e.g. Set up one AI-powered workflow for their business' },
    ],
    build(v) {
      let t = `Create a practical workshop or presentation package`;
      if (v.audience) t += ` for ${v.audience}`;
      if (v.topic) t += ` on ${v.topic}`;
      t += '.';
      if (v.length) t += ` Session length: ${v.length}`;
      if (v.outcome) t += ` Participants should be able to: ${v.outcome}`;
      t += ' Include learning goals, agenda, talking points, slide outline, audience engagement ideas, and a follow-up email.';
      return { task: _cleanPrompt(t) };
    },
  },
};

let wizardStep = 1;
let wizardSelectedKey = null;

function openWizard() {
  const modal = document.getElementById('wizard-modal');
  if (!modal) return;
  _wizardShowStep(1);
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', _handleWizardKeydown);
  const first = modal.querySelector('.wizard-option');
  if (first) first.focus();
}

function closeWizard() {
  const modal = document.getElementById('wizard-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', _handleWizardKeydown);
  wizardStep = 1;
  wizardSelectedKey = null;
}

function _handleWizardKeydown(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeWizard(); }
}

function _wizardShowStep(step) {
  wizardStep = step;
  const step1 = document.getElementById('wizard-step1');
  const step2 = document.getElementById('wizard-step2');
  const heading = document.getElementById('wizard-heading');
  const footer = document.getElementById('wizard-footer');
  if (!step1 || !step2 || !footer) return;

  if (step === 1) {
    show(step1); hide(step2);
    if (heading) heading.textContent = 'What would you like to create?';
    footer.innerHTML = `
      <button id="wizard-blank-btn" type="button" class="btn btn-ghost">Start blank</button>
      <span class="modal-foot-spacer"></span>
      <button id="wizard-cancel-btn" type="button" class="btn btn-ghost">Cancel</button>
    `;
    footer.querySelector('#wizard-blank-btn').addEventListener('click', () => { closeWizard(); startNewWorkflow(currentMode); });
    footer.querySelector('#wizard-cancel-btn').addEventListener('click', closeWizard);
  } else {
    hide(step1); show(step2);
    const cfg = WIZARD_FIELDS[wizardSelectedKey];
    if (heading && cfg) {
      const titles = { research: 'Business research package', proposal: 'Client proposal', email: 'Outreach or follow-up email', 'social-post': 'Social media post', 'weekly-plan': 'Weekly content plan', repurpose: 'Repurpose footage', presentation: 'Presentation or workshop' };
      heading.textContent = titles[wizardSelectedKey] || 'Details';
    }
    _wizardRenderFields();
    footer.innerHTML = `
      <button id="wizard-back-btn" type="button" class="btn btn-ghost">Back</button>
      <span class="modal-foot-spacer"></span>
      <button id="wizard-create-btn" type="button" class="btn btn-primary">Create draft</button>
    `;
    footer.querySelector('#wizard-back-btn').addEventListener('click', () => _wizardShowStep(1));
    footer.querySelector('#wizard-create-btn').addEventListener('click', _wizardCreateDraft);
  }
}

function _wizardRenderFields() {
  const container = document.getElementById('wizard-fields');
  if (!container) return;
  container.innerHTML = '';
  const cfg = WIZARD_FIELDS[wizardSelectedKey];
  if (!cfg) return;

  cfg.fields.forEach((f) => {
    const group = document.createElement('div');
    group.className = 'wizard-field-group';

    const label = document.createElement('label');
    label.className = 'wizard-field-label';
    label.setAttribute('for', `wiz-${f.id}`);
    label.textContent = f.label;
    if (f.optional) {
      const opt = document.createElement('span');
      opt.className = 'wizard-field-optional';
      opt.textContent = ' (optional)';
      label.appendChild(opt);
    }
    group.appendChild(label);

    let input;
    if (f.type === 'select') {
      input = document.createElement('select');
      input.className = 'wizard-field-select';
      (f.options || []).forEach((o) => {
        const option = document.createElement('option');
        option.value = o;
        option.textContent = o;
        input.appendChild(option);
      });
    } else if (f.type === 'textarea') {
      input = document.createElement('textarea');
      input.className = 'wizard-field-textarea';
      input.rows = 3;
      if (f.placeholder) input.placeholder = f.placeholder;
    } else {
      input = document.createElement('input');
      input.type = 'text';
      input.className = 'wizard-field-input';
      if (f.placeholder) input.placeholder = f.placeholder;
    }
    input.id = `wiz-${f.id}`;
    input.name = f.id;
    input.autocomplete = 'off';
    input.spellcheck = false;
    group.appendChild(input);
    container.appendChild(group);
  });

  const firstInput = container.querySelector('input, textarea, select');
  if (firstInput) setTimeout(() => firstInput.focus(), 60);
}

function _wizardGatherValues() {
  const cfg = WIZARD_FIELDS[wizardSelectedKey];
  if (!cfg) return {};
  const vals = {};
  cfg.fields.forEach((f) => {
    const el = document.getElementById(`wiz-${f.id}`);
    vals[f.id] = el ? el.value.trim() : '';
  });
  return vals;
}

function _wizardCreateDraft() {
  const cfg = WIZARD_FIELDS[wizardSelectedKey];
  if (!cfg) return;
  const vals = _wizardGatherValues();
  const result = cfg.build(vals);
  closeWizard();

  if (cfg.mode === 'business') {
    if (els.taskInput) els.taskInput.value = result.task || '';
    setMode('business');
    setWorkspaceView('input');
    if (els.taskInput) els.taskInput.focus();
  } else if (cfg.mode === 'social') {
    clearSocialFormValuesOnly();
    const s = result.social || {};
    if (s.channel && els.socialChannel) els.socialChannel.value = s.channel;
    if (s.starting_point && els.socialStartingPoint) els.socialStartingPoint.value = s.starting_point;
    if (s.content_format && els.socialContentFormat) els.socialContentFormat.value = s.content_format;
    if (s.goal && els.socialGoal) els.socialGoal.value = s.goal;
    if (s.output_depth && els.socialOutputDepth) els.socialOutputDepth.value = s.output_depth;
    if (els.socialTopicNotes) els.socialTopicNotes.value = s.topic_notes || '';
    if (els.socialMediaNotes) els.socialMediaNotes.value = s.media_notes || '';
    setMode('social');
    setWorkspaceView('input');
    if (els.socialTopicNotes) els.socialTopicNotes.focus({ preventScroll: true });
  }
  currentResult = null;
  currentRunMeta = null;
  activeRunFolder = null;
  renderRecentRuns();
}

function _wizardSelectOption(key) {
  if (!WIZARD_FIELDS[key]) return;
  wizardSelectedKey = key;
  _wizardShowStep(2);
}

function startNewWorkflow(mode) {
  audioStop();
  const targetMode = mode || currentMode;
  if (targetMode === 'business') {
    if (els.taskInput) els.taskInput.value = '';
  } else if (targetMode === 'social') {
    clearSocialFormValuesOnly();
  } else if (targetMode === 'agentic') {
    clearAgenticFormValuesOnly();
  } else if (targetMode === 'notebooklm') {
    clearNotebookLMFormValuesOnly();
  }
  currentResult = null;
  currentRunMeta = null;
  activeRunFolder = null;
  renderRecentRuns();
  setMode(targetMode);
  setWorkspaceView('input');
}

function clearAgenticFormValuesOnly() {
  if (els.agenticTimeWindow) els.agenticTimeWindow.value = 'Last 7 days';
  if (els.agenticOutputDepth) els.agenticOutputDepth.value = 'Strategic brief';
  if (els.agenticTopicFocus) els.agenticTopicFocus.value = '';
}

function clearNotebookLMFormValuesOnly() {
  if (els.notebooklmSubject) els.notebooklmSubject.value = '';
  if (els.notebooklmPurpose) els.notebooklmPurpose.value = 'Learn';
  if (els.notebooklmAudience) els.notebooklmAudience.value = 'Ryan';
  if (els.notebooklmOutputType) els.notebooklmOutputType.value = 'Full NotebookLM package';
  if (els.notebooklmNotes) els.notebooklmNotes.value = '';
}

function clearSocialFormValuesOnly() {
  if (els.socialMediaNotes) els.socialMediaNotes.value = '';
  if (els.socialTopicNotes) els.socialTopicNotes.value = '';
  if (els.socialChannel) els.socialChannel.value = 'Open Gulf TikTok';
  if (els.socialStartingPoint) els.socialStartingPoint.value = 'I have a topic';
  if (els.socialContentFormat) els.socialContentFormat.value = 'Short-form video';
  if (els.socialGoal) els.socialGoal.value = 'Educate';
  if (els.socialOutputDepth) els.socialOutputDepth.value = 'Quick post package';
  clearThumbnail();
}

function clearThumbnail() {
  thumbnailData = null;
  if (els.thumbnailFileInput) els.thumbnailFileInput.value = '';
  if (els.thumbnailFilename) {
    els.thumbnailFilename.textContent = 'No image selected';
    els.thumbnailFilename.classList.remove('has-file');
  }
  if (els.thumbnailClearBtn) hide(els.thumbnailClearBtn);
}

function handleThumbnailSelect(file) {
  if (!file) return;
  const allowed = /\.(png|jpe?g|webp)$/i;
  if (!allowed.test(file.name)) {
    alert('Unsupported image format. Please use PNG, JPG, or WEBP.');
    return;
  }
  if (file.size > THUMBNAIL_MAX_BYTES) {
    alert('Image is too large (max 5 MB). Please choose a smaller file.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    thumbnailData = { name: file.name, dataUri: reader.result };
    if (els.thumbnailFilename) {
      els.thumbnailFilename.textContent = file.name;
      els.thumbnailFilename.classList.add('has-file');
    }
    if (els.thumbnailClearBtn) show(els.thumbnailClearBtn);
  };
  reader.onerror = () => {
    alert('Could not read the image file. Please try again.');
  };
  reader.readAsDataURL(file);
}

/* ============================================================ */
/*                         RUN HANDLERS                          */
/* ============================================================ */

function setRunning(isRunning) {
  if (els.runBtn) els.runBtn.disabled = isRunning;
  if (els.clearBtn) els.clearBtn.disabled = isRunning;
  if (els.exampleBtn) els.exampleBtn.disabled = isRunning;
  if (els.runBtn) els.runBtn.textContent = isRunning ? 'Running…' : 'Run workflow';
}

let elapsedTimer = null;
function startElapsed() {
  const t0 = Date.now();
  if (els.elapsed) els.elapsed.textContent = '0s';
  elapsedTimer = setInterval(() => {
    if (els.elapsed) els.elapsed.textContent = `${Math.floor((Date.now() - t0) / 1000)}s`;
  }, 1000);
}
function stopElapsed() {
  if (elapsedTimer) clearInterval(elapsedTimer);
  elapsedTimer = null;
}

function setRunningStatusForMode(mode) {
  if (!els.statusSub) return;
  if (mode === 'social') {
    els.statusSub.innerHTML = 'This typically takes <strong>30&ndash;90 seconds</strong>. The social media agent builds a five-section package: content, script, caption, posting checklist, visual production.';
  } else if (mode === 'agentic') {
    els.statusSub.innerHTML = 'This typically takes <strong>60&ndash;180 seconds</strong>. The analyst is running live web searches across the agentic AI ecosystem and citing sources.';
  } else if (mode === 'notebooklm') {
    els.statusSub.innerHTML = 'This typically takes <strong>20&ndash;60 seconds</strong>. The builder is composing the source prompt, Audio Overview prompt, and study-guide prompts.';
  } else {
    els.statusSub.innerHTML = 'This typically takes <strong>60&ndash;90 seconds</strong>. The five agents run in sequence: research &rarr; writer &rarr; reviewer &rarr; presentation &rarr; email.';
  }
}

function showError(msg) {
  if (els.errorMessage) els.errorMessage.textContent = msg || '';
  show(els.errorRegion);
}

async function runWorkflow() {
  const task = els.taskInput.value.trim();
  if (task.length < 10) { showError('Please describe the task in at least 10 characters.'); return; }
  if (backendUp === false) { showError('Backend is not running. Start the FastAPI server first.'); return; }
  if (openaiKeyConfigured === false) { showError('Anthropic API key is not configured. Open Settings to add your key.'); return; }

  hide(els.errorRegion);
  setRunning(true);
  setRunningStatusForMode('business');
  show(els.status);
  hide(els.viewInputBusiness);
  hide(els.viewInputSocial);
  hide(els.viewRun);
  startElapsed();

  try {
    const res = await fetch(`${BACKEND}/workflows/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ task }),
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try { const j = await res.json(); if (j && j.detail) detail = j.detail; } catch (_) {}
      throw new Error(detail);
    }
    const data = await res.json();
    data.task = task; // attach so run summary can show it
    setMode('business');
    renderResults(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      showError('Backend is not reachable. Start the FastAPI server first.');
      setBackendStatus(false);
    } else { showError(msg); }
    setWorkspaceView('input');
  } finally {
    setRunning(false);
    hide(els.status);
    stopElapsed();
  }
}

async function runSocialWorkflow() {
  const payload = {
    channel: (els.socialChannel && els.socialChannel.value) || '',
    starting_point: (els.socialStartingPoint && els.socialStartingPoint.value) || '',
    content_format: (els.socialContentFormat && els.socialContentFormat.value) || '',
    media_notes: (els.socialMediaNotes && els.socialMediaNotes.value) || '',
    topic_notes: (els.socialTopicNotes && els.socialTopicNotes.value) || '',
    goal: (els.socialGoal && els.socialGoal.value) || '',
    output_depth: (els.socialOutputDepth && els.socialOutputDepth.value) || '',
  };
  if (thumbnailData && thumbnailData.dataUri) {
    payload.image_data = thumbnailData.dataUri;
  }
  if (!payload.channel) { showError('Choose a Channel / Brand before running the social workflow.'); return; }
  if (backendUp === false) { showError('Backend is not running.'); return; }
  if (openaiKeyConfigured === false) { showError('Anthropic API key is not configured. Open Settings to add your key.'); return; }

  // Capture meta now so the run summary has it after completion
  currentRunMeta = { ...payload };

  hide(els.errorRegion);
  if (els.socialRunBtn) { els.socialRunBtn.disabled = true; els.socialRunBtn.textContent = 'Running…'; }
  if (els.socialClearBtn) els.socialClearBtn.disabled = true;
  setRunningStatusForMode('social');
  show(els.status);
  hide(els.viewInputBusiness);
  hide(els.viewInputSocial);
  hide(els.viewRun);
  startElapsed();

  try {
    const res = await fetch(`${BACKEND}/workflows/social-media/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try { const j = await res.json(); if (j && j.detail) detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail); } catch (_) {}
      throw new Error(detail);
    }
    const data = await res.json();
    setMode('social');
    renderSocialResults(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      showError('Backend is not reachable.');
      setBackendStatus(false);
    } else { showError(msg); }
    setWorkspaceView('input');
  } finally {
    if (els.socialRunBtn) { els.socialRunBtn.disabled = false; els.socialRunBtn.textContent = 'Run social workflow'; }
    if (els.socialClearBtn) els.socialClearBtn.disabled = false;
    hide(els.status);
    stopElapsed();
  }
}

async function runAgenticAdvancesWorkflow() {
  const payload = {
    topic_focus: (els.agenticTopicFocus && els.agenticTopicFocus.value) || '',
    time_window: (els.agenticTimeWindow && els.agenticTimeWindow.value) || 'Last 7 days',
    output_depth: (els.agenticOutputDepth && els.agenticOutputDepth.value) || 'Strategic brief',
  };
  if (backendUp === false) { showError('Backend is not running.'); return; }
  if (openaiKeyConfigured === false) { showError('Anthropic API key is not configured. Open Settings to add your key.'); return; }

  currentRunMeta = { ...payload };

  hide(els.errorRegion);
  if (els.agenticRunBtn) { els.agenticRunBtn.disabled = true; els.agenticRunBtn.textContent = 'Running…'; }
  if (els.agenticClearBtn) els.agenticClearBtn.disabled = true;
  setRunningStatusForMode('agentic');
  show(els.status);
  hide(els.viewInputBusiness);
  hide(els.viewInputSocial);
  hide(els.viewInputAgentic);
  hide(els.viewInputNotebooklm);
  hide(els.viewRun);
  startElapsed();

  try {
    const res = await fetch(`${BACKEND}/workflows/agentic-advances/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try { const j = await res.json(); if (j && j.detail) detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail); } catch (_) {}
      throw new Error(detail);
    }
    const data = await res.json();
    setMode('agentic');
    renderAgenticResults(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      showError('Backend is not reachable.');
      setBackendStatus(false);
    } else { showError(msg); }
    setWorkspaceView('input');
  } finally {
    if (els.agenticRunBtn) { els.agenticRunBtn.disabled = false; els.agenticRunBtn.textContent = 'Run Agentic Advances brief'; }
    if (els.agenticClearBtn) els.agenticClearBtn.disabled = false;
    hide(els.status);
    stopElapsed();
  }
}

async function runNotebookLMWorkflow() {
  const subject = (els.notebooklmSubject && els.notebooklmSubject.value || '').trim();
  if (subject.length < 3) {
    showError('Please give the NotebookLM package a subject (at least 3 characters).');
    return;
  }
  const payload = {
    subject,
    purpose: (els.notebooklmPurpose && els.notebooklmPurpose.value) || 'Learn',
    audience: (els.notebooklmAudience && els.notebooklmAudience.value) || 'Ryan',
    output_type: (els.notebooklmOutputType && els.notebooklmOutputType.value) || 'Full NotebookLM package',
    notes: (els.notebooklmNotes && els.notebooklmNotes.value) || '',
  };
  if (backendUp === false) { showError('Backend is not running.'); return; }
  if (openaiKeyConfigured === false) { showError('Anthropic API key is not configured. Open Settings to add your key.'); return; }

  currentRunMeta = { ...payload };

  hide(els.errorRegion);
  if (els.notebooklmRunBtn) { els.notebooklmRunBtn.disabled = true; els.notebooklmRunBtn.textContent = 'Running…'; }
  if (els.notebooklmClearBtn) els.notebooklmClearBtn.disabled = true;
  setRunningStatusForMode('notebooklm');
  show(els.status);
  hide(els.viewInputBusiness);
  hide(els.viewInputSocial);
  hide(els.viewInputAgentic);
  hide(els.viewInputNotebooklm);
  hide(els.viewRun);
  startElapsed();

  try {
    const res = await fetch(`${BACKEND}/workflows/notebooklm/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try { const j = await res.json(); if (j && j.detail) detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail); } catch (_) {}
      throw new Error(detail);
    }
    const data = await res.json();
    setMode('notebooklm');
    renderNotebookLMResults(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      showError('Backend is not reachable.');
      setBackendStatus(false);
    } else { showError(msg); }
    setWorkspaceView('input');
  } finally {
    if (els.notebooklmRunBtn) { els.notebooklmRunBtn.disabled = false; els.notebooklmRunBtn.textContent = 'Build NotebookLM package'; }
    if (els.notebooklmClearBtn) els.notebooklmClearBtn.disabled = false;
    hide(els.status);
    stopElapsed();
  }
}

/* ============================================================ */
/*                       RENDER RESULTS                          */
/* ============================================================ */

function _hideAllResultsModes() {
  hide(els.resultsBusiness);
  hide(els.resultsSocial);
  hide(els.resultsAgentic);
  hide(els.resultsNotebooklm);
}

function renderResults(result) {
  currentResult = result;
  document.querySelector('[data-field="artifact_folder"]').textContent = result.artifact_folder;
  document.querySelector('[data-field="research_summary"]').innerHTML = renderMarkdown(result.research_summary);
  document.querySelector('[data-field="business_document"]').innerHTML = renderMarkdown(result.business_document);
  document.querySelector('[data-field="slide_outline"]').innerHTML = renderMarkdown(result.slide_outline);
  document.querySelector('[data-field="draft_email"]').innerHTML = renderMarkdown(result.draft_email);

  _hideAllResultsModes();
  show(els.resultsBusiness);
  resetEmailStatus();
  resetActionsStatus();
  _resetAllAudioStatuses();

  setMode('business');
  recordRecentRunFromResult(result, 'business');
  updateRunSummary('business', result);
  setWorkspaceView('run');
  buildSidebarOutputNav('business');
}

function renderSocialResults(result) {
  currentResult = result;
  document.querySelector('[data-field="artifact_folder"]').textContent = result.artifact_folder;
  document.querySelector('[data-field="content_package"]').innerHTML = renderMarkdown(result.content_package);
  document.querySelector('[data-field="script"]').innerHTML = renderMarkdown(result.script);
  document.querySelector('[data-field="caption_package"]').innerHTML = renderMarkdown(result.caption_package);
  document.querySelector('[data-field="posting_checklist"]').innerHTML = renderMarkdown(result.posting_checklist);
  const vpEl = document.querySelector('[data-field="visual_production"]');
  if (vpEl) vpEl.innerHTML = renderMarkdown(result.visual_production || '');

  _hideAllResultsModes();
  show(els.resultsSocial);
  resetEmailStatus();
  resetActionsStatus();
  _resetAllAudioStatuses();

  setMode('social');
  recordRecentRunFromResult(result, 'social');
  updateRunSummary('social', result);
  setWorkspaceView('run');
  buildSidebarOutputNav('social');
}

function renderAgenticResults(result) {
  currentResult = result;
  document.querySelector('[data-field="artifact_folder"]').textContent = result.artifact_folder;
  const briefEl = document.querySelector('[data-field="agentic_advances_brief"]');
  if (briefEl) briefEl.innerHTML = renderMarkdown(result.agentic_advances_brief || '');

  _hideAllResultsModes();
  show(els.resultsAgentic);
  // Reveal the single agentic result card so showResultPanel can flip it later.
  const card = document.getElementById('agentic-brief-card');
  if (card) card.classList.remove('hidden');
  resetAgenticEmailStatus();
  resetActionsStatus();
  _resetAllAudioStatuses();

  setMode('agentic');
  recordRecentRunFromResult(result, 'agentic');
  updateRunSummary('agentic', result);
  setWorkspaceView('run');
  buildSidebarOutputNav('agentic');
}

function renderNotebookLMResults(result) {
  currentResult = result;
  document.querySelector('[data-field="artifact_folder"]').textContent = result.artifact_folder;
  const pkgEl = document.querySelector('[data-field="notebooklm_package"]');
  if (pkgEl) pkgEl.innerHTML = renderMarkdown(result.notebooklm_package || '');

  _hideAllResultsModes();
  show(els.resultsNotebooklm);
  const card = document.getElementById('notebooklm-package-card');
  if (card) card.classList.remove('hidden');
  resetNotebookLMEmailStatus();
  resetActionsStatus();
  _resetAllAudioStatuses();

  setMode('notebooklm');
  recordRecentRunFromResult(result, 'notebooklm');
  updateRunSummary('notebooklm', result);
  setWorkspaceView('run');
  buildSidebarOutputNav('notebooklm');
}

/* ============================================================ */
/*                  COPY / ACTIONS / AUDIO                       */
/* ============================================================ */

function wireCopyButtons() {
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!currentResult) return;
      const key = btn.getAttribute('data-target');
      const value = currentResult[key];
      if (typeof value !== 'string') return;
      const ok = await copyToClipboard(value);
      const original = btn.textContent;
      btn.textContent = ok ? 'Copied' : 'Copy failed';
      btn.classList.toggle('is-copied', ok);
      setTimeout(() => { btn.textContent = original; btn.classList.remove('is-copied'); }, 1400);
    });
  });
}

function writeStatus(el, text, kind) {
  if (!el) return;
  el.textContent = text || '';
  el.classList.remove('is-ok', 'is-err');
  if (kind === 'ok') el.classList.add('is-ok');
  if (kind === 'err') el.classList.add('is-err');
}

function setActionsStatus(text, kind) { writeStatus(els.actionsStatus, text, kind); }

function resetActionsStatus() {
  setActionsStatus('');
  document.querySelectorAll('.card-action-status').forEach((el) => writeStatus(el, ''));
  hideDriveSuccessCard();
}

function hideDriveSuccessCard() {
  if (els.driveSuccessCard) els.driveSuccessCard.classList.add('hidden');
  if (els.actionDriveLink) {
    els.actionDriveLink.removeAttribute('href');
  }
  if (els.driveSuccessCopyStatus) els.driveSuccessCopyStatus.textContent = '';
}

function showDriveSuccessCard(data) {
  if (!els.driveSuccessCard) return;
  const count = (data.uploaded_files || []).length;
  if (els.driveSuccessCount) {
    els.driveSuccessCount.textContent = `${count} file${count === 1 ? '' : 's'} uploaded`;
  }
  if (els.driveSuccessPath) {
    const path = data.drive_path || data.drive_folder_name || '';
    els.driveSuccessPath.textContent = path;
    els.driveSuccessPath.title = path;
  }
  if (els.actionDriveLink && data.drive_folder_url) {
    els.actionDriveLink.href = data.drive_folder_url;
  }
  if (els.driveSuccessCopyStatus) els.driveSuccessCopyStatus.textContent = '';
  els.driveSuccessCard.classList.remove('hidden');
}

async function copyDriveLink() {
  if (!els.actionDriveLink) return;
  const url = els.actionDriveLink.href;
  if (!url || url === '#') return;
  const ok = await copyToClipboard(url);
  if (els.driveSuccessCopyStatus) {
    els.driveSuccessCopyStatus.textContent = ok ? 'Link copied.' : 'Copy failed.';
    setTimeout(() => {
      if (els.driveSuccessCopyStatus) els.driveSuccessCopyStatus.textContent = '';
    }, 1600);
  }
}

function statusForButton(btn) {
  const row = btn.closest('.card-actions-row');
  if (row) {
    const span = row.querySelector('.card-action-status');
    if (span) return span;
  }
  return els.actionsStatus;
}

async function postJson(endpoint, body) {
  const res = await fetch(`${BACKEND}${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data && data.detail ? data.detail : `HTTP ${res.status}`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data;
}

async function runAction({ statusEl, label, endpoint, body, success }) {
  if (!currentResult || !currentResult.artifact_folder) {
    writeStatus(statusEl, 'Run a workflow before exporting.', 'err');
    return;
  }
  writeStatus(statusEl, `${label}…`);
  try {
    const data = await postJson(endpoint, body);
    writeStatus(statusEl, success(data), 'ok');
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      setBackendStatus(false);
      writeStatus(statusEl, 'Backend is not reachable. Start the FastAPI server first.', 'err');
    } else { writeStatus(statusEl, msg, 'err'); }
  }
}

function openArtifactFolderAction() {
  return runAction({
    statusEl: els.actionsStatus, label: 'Opening folder',
    endpoint: '/artifacts/open-folder',
    body: { artifact_folder: currentResult && currentResult.artifact_folder },
    success: (data) => `Opened ${data.path}.`,
  });
}

async function copyArtifactFolderAction() {
  if (!currentResult || !currentResult.artifact_folder) {
    setActionsStatus('Run a workflow before copying.', 'err');
    return;
  }
  const ok = await copyToClipboard(currentResult.artifact_folder);
  setActionsStatus(ok ? 'Folder path copied to clipboard.' : 'Could not copy folder path.', ok ? 'ok' : 'err');
}

function exportZipAction() {
  return runAction({
    statusEl: els.actionsStatus, label: 'Building ZIP',
    endpoint: '/artifacts/export-zip',
    body: { artifact_folder: currentResult && currentResult.artifact_folder },
    success: (data) => `ZIP saved: ${data.zip_path}`,
  });
}

function openFileFromCard(statusEl, filename) {
  return runAction({
    statusEl, label: `Opening ${filename}`,
    endpoint: '/artifacts/open-file',
    body: { artifact_folder: currentResult && currentResult.artifact_folder, filename },
    success: (data) => `Opened ${data.path}.`,
  });
}

function openFolderFromCard(statusEl) {
  return runAction({
    statusEl, label: 'Opening folder',
    endpoint: '/artifacts/open-folder',
    body: { artifact_folder: currentResult && currentResult.artifact_folder },
    success: (data) => `Opened ${data.path}.`,
  });
}

function exportDocxFromCard(statusEl) {
  return runAction({
    statusEl, label: 'Exporting DOCX',
    endpoint: '/artifacts/export-docx',
    body: { artifact_folder: currentResult && currentResult.artifact_folder },
    success: (data) => `DOCX exported: ${data.docx_path}`,
  });
}

function exportPptxFromCard(statusEl) {
  return runAction({
    statusEl, label: 'Exporting PPTX',
    endpoint: '/artifacts/export-pptx',
    body: { artifact_folder: currentResult && currentResult.artifact_folder },
    success: (data) => `PPTX exported: ${data.pptx_path}`,
  });
}

function handleCardAction(e) {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');
  const statusEl = statusForButton(btn);
  if (action === 'open-folder') openFolderFromCard(statusEl);
  else if (action === 'open-file') {
    const filename = btn.getAttribute('data-filename');
    if (filename) openFileFromCard(statusEl, filename);
  }
  else if (action === 'export-docx') exportDocxFromCard(statusEl);
  else if (action === 'export-pptx') exportPptxFromCard(statusEl);
}

/* ---------- Audio ---------- */

const audioState = { panelId: null, utterance: null, status: 'idle' };

function _getReadablePanelText(panelId) {
  const card = document.getElementById(panelId);
  if (!card) return '';
  const body = card.querySelector('.result-body, .result-folder');
  if (!body) return '';
  let text = (body.textContent || '').replace(/\s+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');
  return text;
}

function _audioContainerFor(panelId) {
  return document.querySelector(`[data-audio-card="${panelId}"]`);
}

function _setAudioStatus(panelId, text, kind) {
  const container = _audioContainerFor(panelId);
  if (!container) return;
  const span = container.querySelector('.audio-status');
  if (!span) return;
  span.textContent = text || '';
  span.className = 'audio-status';
  if (kind) span.classList.add(`is-${kind}`);
}

function _updateAudioButtons(panelId) {
  const container = _audioContainerFor(panelId);
  if (!container) return;
  const isActive = audioState.panelId === panelId;
  const isReading = isActive && audioState.status === 'reading';
  const isPaused = isActive && audioState.status === 'paused';
  const listenBtn = container.querySelector('[data-audio-action="listen"]');
  const pauseBtn = container.querySelector('[data-audio-action="pause"]');
  const stopBtn = container.querySelector('[data-audio-action="stop"]');
  if (listenBtn) listenBtn.disabled = isReading || isPaused;
  if (pauseBtn) {
    pauseBtn.disabled = !isReading && !isPaused;
    pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
  }
  if (stopBtn) stopBtn.disabled = !isReading && !isPaused;
}

function _resetAllAudioStatuses() {
  document.querySelectorAll('.audio-controls').forEach((container) => {
    const span = container.querySelector('.audio-status');
    if (span) { span.textContent = ''; span.className = 'audio-status'; }
    const panelId = container.getAttribute('data-audio-card');
    if (panelId) _updateAudioButtons(panelId);
  });
}

/* ----- Web Speech voice selection (Option A) ----------------------------
 * speechSynthesis delegates to the OS voices. The legacy Windows SAPI
 * voices ("Microsoft David/Zira Desktop") sound robotic; newer
 * "Natural"/"Neural"/"Online" voices sound far better. We cache the voice
 * list (getVoices() populates asynchronously, hence the 'voiceschanged'
 * refresh) and explicitly pick the best-installed English voice instead of
 * letting the system default play. Returns null when nothing is installed,
 * in which case we leave utter.voice unset (OS default).
 * --------------------------------------------------------------------- */
let _voiceCache = [];
function _refreshVoiceCache() {
  try { _voiceCache = window.speechSynthesis.getVoices() || []; }
  catch (_) { _voiceCache = []; }
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  _refreshVoiceCache();
  try { window.speechSynthesis.addEventListener('voiceschanged', _refreshVoiceCache); }
  catch (_) {}
}
function _pickBestVoice() {
  if (!_voiceCache.length) _refreshVoiceCache();
  if (!_voiceCache.length) return null;
  const enVoices = _voiceCache.filter((v) => /^en[-_]?/i.test(v.lang || ''));
  const pool = enVoices.length ? enVoices : _voiceCache;
  const scoreOf = (v) => {
    const name = (v.name || '').toLowerCase();
    const lang = (v.lang || '').toLowerCase();
    let s = 0;
    if (name.includes('natural')) s += 100;
    if (name.includes('neural')) s += 90;
    if (name.includes('online')) s += 60;       // Edge/Azure-backed, very natural
    if (/\b(aria|jenny|guy|andrew|ava|emma|brian|michelle)\b/.test(name)) s += 40;
    if (name.includes('zira') || name.includes('mark')) s += 10; // legacy SAPI
    if (name.includes('david')) s += 5;
    if (lang === 'en-us') s += 8;
    if (v.localService === false) s += 3;        // network neural voices
    if (v.default) s += 2;
    return s;
  };
  let best = null, bestScore = -1;
  for (const v of pool) {
    const s = scoreOf(v);
    if (s > bestScore) { best = v; bestScore = s; }
  }
  return best;
}
function _applyBestVoice(utter) {
  const v = _pickBestVoice();
  if (v) { utter.voice = v; utter.lang = v.lang || 'en-US'; }
  return utter;
}

function audioListen(panelId) {
  if (typeof window.speechSynthesis === 'undefined') {
    _setAudioStatus(panelId, 'Audio not supported.', 'empty');
    return;
  }
  audioStop();
  const text = _getReadablePanelText(panelId);
  if (!text) { _setAudioStatus(panelId, 'Nothing to read yet.', 'empty'); return; }
  const utt = new SpeechSynthesisUtterance(text);
  _applyBestVoice(utt);
  utt.rate = 1.0; utt.pitch = 1.0;
  utt.onend = () => {
    if (audioState.panelId !== panelId) return;
    audioState.panelId = null; audioState.utterance = null; audioState.status = 'idle';
    _updateAudioButtons(panelId);
    _setAudioStatus(panelId, 'Finished.', 'finished');
  };
  utt.onerror = (e) => {
    if (audioState.panelId !== panelId) return;
    audioState.panelId = null; audioState.utterance = null; audioState.status = 'idle';
    _updateAudioButtons(panelId);
    if (e && e.error === 'interrupted') return;
    _setAudioStatus(panelId, 'Audio error.', 'empty');
  };
  audioState.panelId = panelId; audioState.utterance = utt; audioState.status = 'reading';
  try { window.speechSynthesis.speak(utt); } catch (err) {
    audioState.panelId = null; audioState.utterance = null; audioState.status = 'idle';
    _setAudioStatus(panelId, 'Audio failed to start.', 'empty');
    return;
  }
  _updateAudioButtons(panelId);
  _setAudioStatus(panelId, 'Reading…', 'reading');
}

function audioPauseResume(panelId) {
  if (audioState.panelId !== panelId) return;
  if (audioState.status === 'reading') {
    window.speechSynthesis.pause(); audioState.status = 'paused';
    _updateAudioButtons(panelId); _setAudioStatus(panelId, 'Paused.', 'paused');
  } else if (audioState.status === 'paused') {
    window.speechSynthesis.resume(); audioState.status = 'reading';
    _updateAudioButtons(panelId); _setAudioStatus(panelId, 'Reading…', 'reading');
  }
}

function audioStop() {
  if (typeof window.speechSynthesis === 'undefined') return;
  if (!audioState.panelId) return;
  const prev = audioState.panelId;
  audioState.panelId = null; audioState.utterance = null; audioState.status = 'idle';
  try { window.speechSynthesis.cancel(); } catch (_) {}
  _updateAudioButtons(prev);
  _setAudioStatus(prev, 'Stopped.', 'stopped');
}

function handleAudioClick(e) {
  const btn = e.target.closest('[data-audio-action]');
  if (!btn) return;
  const container = btn.closest('[data-audio-card]');
  if (!container) return;
  const panelId = container.getAttribute('data-audio-card');
  const action = btn.getAttribute('data-audio-action');
  if (action === 'listen') audioListen(panelId);
  else if (action === 'pause') audioPauseResume(panelId);
  else if (action === 'stop') audioStop();
}

/* ============================================================ */
/*                      APPROVE & SEND EMAIL                     */
/* ============================================================ */

function resetEmailStatus() {
  if (!els.sendEmailStatus) return;
  els.sendEmailStatus.textContent = '';
  els.sendEmailStatus.className = 'email-status';
}

function parseDraftEmail(raw) {
  const lines = (raw || '').split(/\r?\n/);
  if (lines.length && /^subject:\s*/i.test(lines[0])) {
    const subject = lines[0].replace(/^subject:\s*/i, '').trim();
    let i = 1;
    while (i < lines.length && lines[i].trim() === '') i++;
    const body = lines.slice(i).join('\n').trim();
    return { subject, body };
  }
  return { subject: '', body: (raw || '').trim() };
}

function resetAgenticEmailStatus() {
  if (!els.agenticSendEmailStatus) return;
  els.agenticSendEmailStatus.textContent = '';
  els.agenticSendEmailStatus.className = 'email-status';
}

function resetNotebookLMEmailStatus() {
  if (!els.notebooklmSendEmailStatus) return;
  els.notebooklmSendEmailStatus.textContent = '';
  els.notebooklmSendEmailStatus.className = 'email-status';
}

async function _sendApprovedArtifactEmail({ subject, body, btn, statusEl, confirmText, doneLabel }) {
  if (!body || !body.trim()) {
    statusEl.className = 'email-status is-err';
    statusEl.textContent = 'Nothing to send — the artifact is empty.';
    return;
  }
  const ok = window.confirm(confirmText);
  if (!ok) return;
  if (btn) btn.disabled = true;
  statusEl.className = 'email-status';
  statusEl.textContent = 'Sending…';
  try {
    const res = await fetch(`${BACKEND}/email/send-approved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    statusEl.className = 'email-status is-ok';
    const to = data && data.to_email ? ` to ${data.to_email}` : '';
    statusEl.textContent = `${doneLabel}${to}.`;
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    statusEl.className = 'email-status is-err';
    statusEl.textContent = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
      ? 'Backend is not reachable.'
      : msg;
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function sendAgenticEmail() {
  if (!currentResult || !currentResult.agentic_advances_brief) return;
  await _sendApprovedArtifactEmail({
    subject: 'Ridian Command Center — Agentic Advances Brief',
    body: currentResult.agentic_advances_brief,
    btn: els.agenticSendEmailBtn,
    statusEl: els.agenticSendEmailStatus,
    confirmText: 'Send this Agentic Advances brief to your configured email address?',
    doneLabel: 'Brief sent successfully',
  });
}

async function sendNotebookLMEmail() {
  if (!currentResult || !currentResult.notebooklm_package) return;
  await _sendApprovedArtifactEmail({
    subject: 'Ridian Command Center — NotebookLM Package',
    body: currentResult.notebooklm_package,
    btn: els.notebooklmSendEmailBtn,
    statusEl: els.notebooklmSendEmailStatus,
    confirmText: 'Send this NotebookLM package to your configured email address?',
    doneLabel: 'Package sent successfully',
  });
}

async function sendApprovedEmail() {
  if (!currentResult || !currentResult.draft_email) return;
  const ok = window.confirm('Send this generated email to your configured email address?');
  if (!ok) return;
  const { subject, body } = parseDraftEmail(currentResult.draft_email);
  if (!body) {
    els.sendEmailStatus.className = 'email-status is-err';
    els.sendEmailStatus.textContent = 'Email body is empty — nothing to send.';
    return;
  }
  const finalSubject = subject || DEFAULT_EMAIL_SUBJECT;
  els.sendEmailBtn.disabled = true;
  els.sendEmailStatus.className = 'email-status';
  els.sendEmailStatus.textContent = 'Sending…';
  try {
    const res = await fetch(`${BACKEND}/email/send-approved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: finalSubject, body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    els.sendEmailStatus.className = 'email-status is-ok';
    const to = data && data.to_email ? ` to ${data.to_email}` : '';
    els.sendEmailStatus.textContent = `Email sent successfully${to}.`;
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    els.sendEmailStatus.className = 'email-status is-err';
    els.sendEmailStatus.textContent = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
      ? 'Backend is not reachable.' : msg;
  } finally { els.sendEmailBtn.disabled = false; }
}

/* ============================================================ */
/*                       GOOGLE DRIVE                            */
/* ============================================================ */

let googleConnected = null;
let googleConnectedEmail = null;

function setGoogleStatusUI(state) {
  if (els.googleStatusLabel) {
    googleConnected = !!state.connected;
    googleConnectedEmail = state.email || null;
    els.googleStatusLabel.classList.remove('is-connected', 'is-disconnected', 'is-err');
    if (state.error) {
      els.googleStatusLabel.classList.add('is-err');
      els.googleStatusLabel.textContent = state.error;
    } else if (state.connected) {
      els.googleStatusLabel.classList.add('is-connected');
      els.googleStatusLabel.textContent = state.email ? `Connected as ${state.email}` : 'Connected';
    } else {
      els.googleStatusLabel.classList.add('is-disconnected');
      els.googleStatusLabel.textContent = 'Not connected';
    }
    if (els.googleConnectBtn) {
      els.googleConnectBtn.disabled = !!state.busy;
      els.googleConnectBtn.textContent = state.busy ? 'Waiting for sign-in…' : (state.connected ? 'Reconnect Google Drive' : 'Connect Google Drive');
    }
    if (els.googleDisconnectBtn) els.googleDisconnectBtn.disabled = !state.connected || !!state.busy;
  }
  // Header pill mirrors connection state
  if (els.googlePill && els.googlePillLabel) {
    els.googlePill.classList.remove('is-up', 'is-down', 'is-unknown');
    els.googlePill.classList.remove('hidden');
    if (state.connected) {
      els.googlePill.classList.add('is-up');
      els.googlePillLabel.textContent = 'Drive online';
    } else {
      els.googlePill.classList.add('is-down');
      els.googlePillLabel.textContent = 'Drive offline';
    }
  }
}

async function loadGoogleStatus() {
  setGoogleStatusUI({ connected: false, email: null, error: 'Checking…' });
  try {
    const res = await fetch(`${BACKEND}/google/status`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    setGoogleStatusUI(await res.json());
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    setGoogleStatusUI({ connected: false, email: null, error: /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg) ? 'Backend not reachable.' : `Status error: ${msg}` });
  }
}

// v4.3 two-phase connect: the backend returns the consent URL and we open it
// from the DESKTOP — window.open routes through Electron's
// setWindowOpenHandler to shell.openExternal (the system default browser).
// The hidden packaged backend cannot open a browser itself, and its old
// attempt failed silently. We then poll /google/status until the background
// exchange finishes, and surface EVERY failure — a click may never be a
// silent no-op.
let _googlePollTimer = null;
function _googleStopPoll() {
  if (_googlePollTimer) { clearInterval(_googlePollTimer); _googlePollTimer = null; }
}

async function connectGoogleDrive() {
  _googleStopPoll();
  setGoogleStatusUI({ connected: googleConnected, email: googleConnectedEmail, busy: true });
  setSettingsStatus('Opening your browser for Google sign-in…');
  try {
    const res = await fetch(`${BACKEND}/google/connect`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    if (!data.auth_url) throw new Error('Backend did not return a sign-in URL.');
    window.open(data.auth_url);
    setSettingsStatus('Complete the Google sign-in in your browser…');
    let waited = 0;
    _googlePollTimer = setInterval(async () => {
      waited += 2;
      try {
        const s = await fetch(`${BACKEND}/google/status`).then((r) => (r.ok ? r.json() : null));
        if (!s) return;
        if (s.connected) {
          _googleStopPoll();
          setGoogleStatusUI(s);
          setSettingsStatus(`Connected as ${s.email || 'your Google account'}.`, 'ok');
          return;
        }
        if (s.flow_error) {
          _googleStopPoll();
          setGoogleStatusUI({ connected: false, email: null });
          setSettingsStatus(`Google connect failed: ${s.flow_error}`, 'err');
          return;
        }
        if (!s.in_progress) {
          _googleStopPoll();
          setGoogleStatusUI({ connected: false, email: null });
          setSettingsStatus('Google connect did not complete — try again.', 'err');
          return;
        }
        if (waited >= 310) {
          _googleStopPoll();
          setGoogleStatusUI({ connected: false, email: null });
          setSettingsStatus('Google connect timed out. If no browser window opened, try again.', 'err');
        }
      } catch (_) { /* transient poll failure — keep waiting */ }
    }, 2000);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    setGoogleStatusUI({ connected: false, email: null });
    setSettingsStatus(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg) ? 'Backend is not reachable.' : msg, 'err');
  }
}

async function disconnectGoogleDrive() {
  const ok = window.confirm('Disconnect Google Drive? The saved token will be deleted from this machine.');
  if (!ok) return;
  setGoogleStatusUI({ connected: googleConnected, email: googleConnectedEmail, busy: true });
  try {
    const res = await fetch(`${BACKEND}/google/disconnect`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    setGoogleStatusUI(data);
    setSettingsStatus('Disconnected from Google Drive.', 'ok');
  } catch (err) {
    setSettingsStatus(`Disconnect failed: ${err && err.message ? err.message : err}`, 'err');
    loadGoogleStatus();
  }
}

async function uploadArtifactsToDrive() {
  if (!currentResult || !currentResult.artifact_folder) {
    setActionsStatus('Run a workflow before uploading to Drive.', 'err');
    return;
  }
  if (googleConnected === false) {
    setActionsStatus('Google Drive is not connected. Open Settings to connect.', 'err');
    return;
  }
  if (googleConnected === null) {
    await loadGoogleStatus();
    if (googleConnected === false) {
      setActionsStatus('Google Drive is not connected. Open Settings to connect.', 'err');
      return;
    }
  }
  const ok = window.confirm("Upload this workflow's output folder to your connected Google Drive?");
  if (!ok) return;
  hideDriveSuccessCard();
  setActionsStatus('Uploading to Google Drive…');
  if (els.actionUploadDrive) els.actionUploadDrive.disabled = true;
  try {
    const res = await fetch(`${BACKEND}/google/upload-artifacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: currentResult.artifact_folder }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    // Clear the in-progress status line; the rich card carries the full
    // success state from here on.
    setActionsStatus('');
    showDriveSuccessCard(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    if (/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)) {
      setBackendStatus(false);
      setActionsStatus('Backend is not reachable.', 'err');
    } else { setActionsStatus(msg, 'err'); }
  } finally {
    if (els.actionUploadDrive) els.actionUploadDrive.disabled = false;
  }
}

/* ============================================================ */
/*                       SETTINGS MODAL                          */
/* ============================================================ */

function setSettingsStatus(text, kind) {
  if (!els.settingsStatus) return;
  els.settingsStatus.textContent = text || '';
  els.settingsStatus.className = 'settings-status';
  if (kind === 'ok') els.settingsStatus.classList.add('is-ok');
  if (kind === 'err') els.settingsStatus.classList.add('is-err');
}

/* ============================================================ */
/*                     THEME / APPEARANCE                        */
/* ============================================================ */

const THEME_STORAGE_KEY = 'ridian.appearance';

function _readSavedTheme() {
  try { return window.localStorage.getItem(THEME_STORAGE_KEY) || ''; }
  catch (_) { return ''; }
}

function _writeSavedTheme(pref) {
  try {
    if (pref) window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    else window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch (_) { /* private mode / disabled storage */ }
}

// Account-menu appearance switcher. Uses the existing appearance preference.
function _syncAccountAppearance() {
  const current = _readSavedTheme() || 'system';
  document.querySelectorAll('[data-rail-theme]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.railTheme === current));
  });
}
document.querySelectorAll('[data-rail-theme]').forEach((button) => {
  button.addEventListener('click', () => {
    const pref = button.dataset.railTheme;
    applyTheme(pref);
    _syncAccountAppearance();
    const field = document.querySelector('[name="appearance"]');
    if (field) {
      field.value = pref;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
});
document.getElementById('rail-account-menu')?.addEventListener('toggle', _syncAccountAppearance);
document.addEventListener('pointerdown', (event) => {
  const menu = document.getElementById('rail-account-menu');
  if (menu?.open && !menu.contains(event.target)) menu.open = false;
});

function applyTheme(pref) {
  const val = (pref || 'system').toLowerCase();
  if (val === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  } else if (val === 'light') {
    document.documentElement.dataset.theme = 'light';
  } else {
    // system
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.documentElement.dataset.theme = prefersDark ? 'dark' : 'light';
  }
  _writeSavedTheme(val);
}

// Apply the saved theme IMMEDIATELY at script eval time so the UI doesn't
// flash light on startup while the backend /settings fetch is still in
// flight, and so a slow or unreachable backend doesn't wipe the user's
// preference back to 'system'. The later /settings fetch updates this
// once a fresh value is available.
(function bootstrapTheme() {
  const saved = _readSavedTheme();
  applyTheme(saved || 'system');
})();

// Listen for OS theme changes when in system mode
try {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    const saved = (cachedSettings && cachedSettings.appearance) || _readSavedTheme() || 'system';
    if (saved === 'system' || !saved) applyTheme('system');
  });
} catch (_) { /* matchMedia listener not supported */ }

function applySettingsToForm(settings) {
  if (!els.settingsForm) return;
  SETTINGS_FIELDS.forEach((name) => {
    const input = els.settingsForm.elements.namedItem(name);
    if (!input) return;
    if (name === 'appearance') {
      input.value = settings[name] || 'system';
    } else if (name === 'quickbooks_environment') {
      // Unset means the safe default — mirror quickbooks_service.get_environment.
      input.value = settings[name] === 'production' ? 'production' : 'sandbox';
    } else {
      input.value = settings[name] || '';
    }
  });
  SETTINGS_BOOL_FIELDS.forEach((name) => {
    const input = els.settingsForm.elements.namedItem(name);
    if (!input) return;
    // Treat "true"/"1"/"yes"/"on" as checked; everything else (including
    // empty / missing) as unchecked. A missing key takes that field's own
    // backend default (SETTINGS_BOOL_DEFAULTS) — auto-upload ON, the
    // companion network surface OFF.
    const raw = (settings[name] == null
      ? (SETTINGS_BOOL_DEFAULTS[name] || 'false')
      : String(settings[name])).toLowerCase().trim();
    input.checked = (raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on');
  });
  SETTINGS_SECRET_FIELDS.forEach((name) => {
    const input = els.settingsForm.elements.namedItem(name);
    if (input) input.value = '';
  });
  if (els.settingsAnthropicKeyHint) {
    if (settings.anthropic_api_key_configured) {
      els.settingsAnthropicKeyHint.className = 'field-hint is-ok';
      els.settingsAnthropicKeyHint.textContent = 'An Anthropic API key is currently saved. Leave blank to keep it; type a new one to replace it.';
    } else {
      els.settingsAnthropicKeyHint.className = 'field-hint';
      els.settingsAnthropicKeyHint.textContent = 'Paste your Anthropic API key here. Get one at console.anthropic.com/settings/keys.';
    }
  }
  if (els.settingsOpenaiKeyHint) {
    if (settings.openai_api_key_configured) {
      els.settingsOpenaiKeyHint.className = 'field-hint is-ok';
      els.settingsOpenaiKeyHint.textContent = 'An OpenAI key is saved (voice input only). Leave blank to keep it.';
    } else {
      els.settingsOpenaiKeyHint.className = 'field-hint';
      els.settingsOpenaiKeyHint.textContent = 'Optional — only needed for microphone voice input (Whisper).';
    }
  }
  if (els.settingsPasswordHint) {
    if (settings.smtp_password_configured) {
      els.settingsPasswordHint.className = 'field-hint is-ok';
      els.settingsPasswordHint.textContent = 'A password is currently saved. Leave blank to keep it; type a new one to replace it.';
    } else {
      els.settingsPasswordHint.className = 'field-hint';
      els.settingsPasswordHint.textContent = 'No password saved yet. For Gmail use an App Password.';
    }
  }
  if (els.settingsQboSecretHint) {
    if (settings.quickbooks_client_secret_configured) {
      els.settingsQboSecretHint.className = 'field-hint is-ok';
      els.settingsQboSecretHint.textContent = 'A client secret is currently saved. Leave blank to keep it; type a new one to replace it.';
    } else {
      els.settingsQboSecretHint.className = 'field-hint';
      els.settingsQboSecretHint.textContent = 'No client secret saved yet.';
    }
  }
  if (els.settingsTwilioTokenHint) {
    if (settings.twilio_auth_token_configured) {
      els.settingsTwilioTokenHint.className = 'field-hint is-ok';
      els.settingsTwilioTokenHint.textContent = 'A Twilio Auth Token is currently saved. Leave blank to keep it; type a new one to replace it.';
    } else {
      els.settingsTwilioTokenHint.className = 'field-hint';
      els.settingsTwilioTokenHint.textContent = 'No Twilio Auth Token saved yet. Texts go only to the labels listed under Recipients, and only after you approve each one.';
    }
  }
  if (els.settingsOutputsPath) els.settingsOutputsPath.textContent = settings.outputs_path || '—';
  // Programmatic (re)load: the form now mirrors the stored truth.
  _settingsDirty = false;
}

async function loadSettingsIntoForm() {
  setSettingsStatus('Loading…');
  try {
    const res = await fetch(`${BACKEND}/settings`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    cachedSettings = data;
    applySettingsToForm(data);
    setSettingsStatus('');
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    setSettingsStatus(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg) ? 'Backend is not reachable.' : `Could not load settings: ${msg}`, 'err');
  }
}

/* ============================================================ */
/*   WORKSPACE VIEW MANAGER (v6.1) — exactly one view at a time  */
/* ============================================================ */
// Settings, Morning brief, Approvals and Audit are FULL-PAGE views that
// each claim the chat pane's grid cell (.settings-view sets grid-column 2 /
// grid-row 1). They used to open and close independently, which let two
// contradictory states exist:
//
//   open Brief -> open Settings   => BOTH views visible, stacked in one cell
//   ...then close Settings        => the close restored .operator-main while
//                                    the Brief was STILL open. With cell
//                                    (2,1) already taken by the Brief, the
//                                    chat pane auto-placed into an implicit
//                                    row 2 / column 1 — a 240px-wide composer
//                                    under the rail — and the implicit row
//                                    stole height from row 1, squeezing the
//                                    Brief so only its first sections fit.
//
// One manager now owns the whole switch: every view is hidden, the requested
// one is shown, and the chat pane is visible only when no view is. Views can
// never disagree about who owns the cell.
const WORKSPACE_VIEW_IDS = ['settings-view', 'brief-view', 'approvals-view',
                            'audit-view', 'obligations-view', 'routing-view'];
let _activeWorkspaceView = null;
let sovereignUI = null;

// v6.9.5: unsaved settings edits are the one thing navigation may not
// silently discard. Set by any input/change inside the settings form,
// cleared when the form is (re)loaded from the backend or saved.
let _settingsDirty = false;

function _showWorkspaceView(id) {
  // Leaving Settings with unsaved edits requires consent — EVERY route out
  // (another view, Escape, New chat, a thread click) funnels through here,
  // so the guard cannot be bypassed by one forgotten call site.
  if (_activeWorkspaceView === 'settings-view' && id !== 'settings-view'
      && _settingsDirty) {
    if (!window.confirm('You have unsaved settings changes. Discard them and leave?')) {
      return false;
    }
    _settingsDirty = false;              // consent given — they are gone
  }
  const main = document.querySelector('.operator-main');
  for (const viewId of WORKSPACE_VIEW_IDS) {
    const el = document.getElementById(viewId);
    if (el) el.classList.toggle('hidden', viewId !== id);
  }
  if (main) main.classList.toggle('hidden', id !== null);
  _activeWorkspaceView = id;
  sovereignUI?.workspaceChanged(id);
  _railMarkCurrent(id);
  // One Escape handler for all four views — no per-view listener can leak
  // and close a view that is no longer the one on screen.
  document.removeEventListener('keydown', _workspaceViewKeydown);
  if (id) document.addEventListener('keydown', _workspaceViewKeydown);
  return true;
}

// v7.6: the rail marks where you are — Operations when the chat pane shows.
// The map is local: this runs during initial load, before later consts exist.
function _railMarkCurrent(viewId) {
  const byView = {
    'approvals-view': 'rail-approvals-btn', 'obligations-view': 'rail-obligations-btn',
    'brief-view': 'rail-brief-btn', 'audit-view': 'rail-audit-btn', 'settings-view': 'rail-settings-btn',
    'routing-view': 'rail-routing-btn',
  };
  const current = viewId ? byView[viewId] : 'rail-operations-btn';
  ['rail-operations-btn', ...Object.values(byView)].forEach((btnId) => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.classList.toggle('is-current', btnId === current);
    if (btnId === current) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

function _workspaceViewKeydown(e) {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  switch (_activeWorkspaceView) {
    case 'settings-view': closeSettings(); break;
    case 'brief-view': closeMorningBrief(); break;
    case 'approvals-view': closeApprovals(); break;
    case 'audit-view': closeAuditLog(); break;
    case 'obligations-view': closeObligations(); break;
    default: _showWorkspaceView(null);
  }
}

/* v6.5: honest global-hotkey state. registerGlobalHotkey returns false when
   another app owns the combination; before this, that surfaced only as a
   one-time dialog at startup — dismiss it and the app LOOKED fine while the
   hotkey did nothing. Settings now shows the live registration state with
   the reason, and applies changes immediately over IPC (no restart). */
function _renderHotkeyStatus(status) {
  const el = document.getElementById('settings-hotkey-status');
  if (!el || !status) return;
  el.className = status.ok ? 'is-ok' : 'is-err';
  if (status.ok) {
    el.textContent = `✓ Active: ${status.active}`;
  } else {
    const fallback = status.active
      ? ` Still using ${status.active}.`
      : ' No global hotkey is active.';
    el.textContent = `✗ ${status.accelerator} unregistered (${status.reason}): `
      + `${status.detail}${fallback}`;
  }
}

async function _refreshHotkeyStatus() {
  if (!window.ridian || typeof window.ridian.hotkeyStatus !== 'function') return;
  try { _renderHotkeyStatus(await window.ridian.hotkeyStatus()); } catch (_e) { /* dev browser */ }
}

async function _applyHotkeyFromForm() {
  if (!window.ridian || typeof window.ridian.applyHotkey !== 'function') return;
  const input = els.settingsForm && els.settingsForm.elements.namedItem('operator_global_hotkey');
  if (!input) return;
  try {
    _renderHotkeyStatus(await window.ridian.applyHotkey(input.value.trim()));
  } catch (_e) { /* dev browser without IPC */ }
}

// v4.9: Settings is a FULL-PAGE view in the chat pane's grid cell — not a
// modal. The rail stays; back returns to the chat.
function openSettings() {
  const view = document.getElementById('settings-view');
  if (!view) return;
  if (!_showWorkspaceView('settings-view')) return;
  // Always open at the top. (The old modal auto-focused a mid-form field,
  // which scrolled it open mid-list — no autofocus, explicit scrollTop.)
  const scroll = view.querySelector('.settings-scroll');
  if (scroll) scroll.scrollTop = 0;
  loadSettingsIntoForm().then(() => { if (scroll) scroll.scrollTop = 0; });
  // Verified-state dots: neutral until proven this session.
  _setKeyDot('settings-dot-anthropic', null);
  _setKeyDot('settings-dot-openai', null);
  _setKeyDot('settings-dot-drive', null);
  _setKeyDot('settings-dot-gmail', null);
  _setKeyDot('settings-dot-calendar', null);
  _googleRowsRefresh();
  _companionRefresh();
  _owsRefresh();            // v7.1 Owner Workspace sync state
  // Status lines must reflect the CURRENT state on every open — a failure
  // message from a previous attempt must never greet the user as if it
  // described the present.
  _qbSetStatus('');
  _qbRefreshStatus();
  _refreshHotkeyStatus();   // v6.5: live registration state, never assumed
}

// Verified-state dot helper: null = neutral (unverified), true = verified
// working, false = verification failed. "Saved" alone never turns a dot on.
function _setKeyDot(id, state) {
  const dot = document.getElementById(id);
  if (!dot) return;
  dot.classList.remove('is-ok', 'is-err');
  if (state === true) dot.classList.add('is-ok');
  if (state === false) dot.classList.add('is-err');
}

function openTips() {
  if (!els.tipsModal) return;
  els.tipsModal.classList.remove('hidden');
  els.tipsModal.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', handleTipsKeydown);
  if (els.tipsDoneBtn) els.tipsDoneBtn.focus();
}

function closeTips() {
  if (!els.tipsModal) return;
  els.tipsModal.classList.add('hidden');
  els.tipsModal.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', handleTipsKeydown);
  if (els.sidebarTipsBtn) els.sidebarTipsBtn.focus();
}

function handleTipsKeydown(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeTips(); }
}

function closeSettings() {
  if (!_showWorkspaceView(null)) return;
  setSettingsStatus('');
}

// Returns true when the save persisted, false on any failure — so flows
// that save as a STEP (Connect QuickBooks) can branch on the outcome.
async function saveSettings(e) {
  if (e) e.preventDefault();
  if (!els.settingsForm) return false;
  const fd = new FormData(els.settingsForm);
  const payload = {};
  SETTINGS_FIELDS.forEach((name) => {
    // Fields not rendered in the UI (e.g. SMTP, Drive root folder after the
    // v4.9 settings rebuild) are OMITTED, never sent blank — omitted means
    // "leave the stored value alone" on the backend. Sending '' would
    // silently CLEAR settings we only removed from the screen.
    if (!els.settingsForm.elements.namedItem(name)) return;
    payload[name] = (fd.get(name) || '').toString().trim();
  });
  SETTINGS_SECRET_FIELDS.forEach((name) => {
    const v = (fd.get(name) || '').toString();
    if (v !== '') payload[name] = v;
  });
  // Bool fields: read .checked directly because FormData omits unchecked boxes,
  // and "omitted" on the backend means "leave alone" rather than "false."
  SETTINGS_BOOL_FIELDS.forEach((name) => {
    const input = els.settingsForm.elements.namedItem(name);
    if (input) payload[name] = input.checked ? 'true' : 'false';
  });
  els.settingsSaveBtn.disabled = true;
  setSettingsStatus('Saving…');
  try {
    const res = await fetch(`${BACKEND}/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    cachedSettings = data;
    applySettingsToForm(data);           // also clears _settingsDirty
    applyTheme(data.appearance);
    pollHealth();
    // Surface the Drive root-folder validation result inline. The save
    // itself succeeded; this only tells the operator whether uploads into
    // the configured folder will work.
    if (data.root_folder_validation) {
      renderRootFolderValidation(data.root_folder_validation);
      // If validation has anything actionable to say, keep the toast neutral
      // and let the inline message carry the detail.
      setSettingsStatus('Settings saved.', 'ok');
    } else {
      setSettingsStatus('Settings saved.', 'ok');
    }
    setTimeout(() => {
      if (els.settingsStatus && els.settingsStatus.textContent === 'Settings saved.') setSettingsStatus('');
    }, 2500);
    // v6.5: apply the (possibly changed) global hotkey NOW — no restart.
    // The status line under the field tells the truth either way.
    _applyHotkeyFromForm();
    // A save can change the QuickBooks environment — the status line must
    // reflect it immediately (e.g. show the reconnect-needed mismatch),
    // not wait for the modal to be reopened. Suppressed while the Connect
    // flow drives the status line itself (its save would race this fetch).
    if (!_qbConnecting) _qbRefreshStatus();
    _owsRefresh();          // v7.1: a changed Owner Workspace site shows at once
    return true;
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    setSettingsStatus(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg) ? 'Backend is not reachable.' : `Could not save: ${msg}`, 'err');
    return false;
  } finally { els.settingsSaveBtn.disabled = false; }
}

function renderRootFolderValidation(result) {
  const status = document.getElementById('settings-root-folder-status');
  if (!status) return;
  status.classList.remove('is-ok', 'is-err', 'is-warn');
  if (!result) { status.textContent = ''; return; }
  if (result.ok && result.blank) {
    status.classList.add('is-ok');
    status.textContent = result.detail || 'No root folder set — Ridian will manage its own folder.';
  } else if (result.ok) {
    status.classList.add('is-ok');
    status.textContent = result.detail || `Connected to '${result.folder_name || result.folder_id}'.`;
  } else {
    status.classList.add('is-err');
    status.textContent = result.detail || 'Folder is not accessible.';
  }
}

async function testRootFolderAccess() {
  const input = document.getElementById('settings-root-folder-input');
  const status = document.getElementById('settings-root-folder-status');
  if (!input || !status) return;
  const value = (input.value || '').trim();
  status.classList.remove('is-ok', 'is-err', 'is-warn');
  status.textContent = 'Checking Drive access…';
  try {
    const res = await fetch(
      `${BACKEND}/google/validate-root-folder?folder_id_or_url=${encodeURIComponent(value)}`,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data && data.detail) || `HTTP ${res.status}`;
      status.classList.add('is-err');
      status.textContent = typeof msg === 'string' ? msg : JSON.stringify(msg);
      return;
    }
    renderRootFolderValidation(data);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    status.classList.add('is-err');
    status.textContent = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
      ? 'Backend is not reachable.'
      : `Check failed: ${msg}`;
  }
}

async function testEmailSettings() {
  const ok = window.confirm('Send a test email to your saved default recipient using the current SMTP settings?');
  if (!ok) return;
  els.settingsTestEmailBtn.disabled = true;
  setSettingsStatus('Sending test email…');
  try {
    const res = await fetch(`${BACKEND}/email/send-approved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: 'Ridian Agency SMTP test',
        body: 'This is a test email sent from the Ridian Agency Settings panel. If you received this, your SMTP credentials are working.\n\n— Ridian Agency',
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    }
    const to = data && data.to_email ? ` to ${data.to_email}` : '';
    setSettingsStatus(`Test email sent${to}.`, 'ok');
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    setSettingsStatus(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg) ? 'Backend is not reachable.' : msg, 'err');
  } finally { els.settingsTestEmailBtn.disabled = false; }
}

/* ============================================================ */
/*                  PROMPT LIBRARIES (BUSINESS + SOCIAL)         */
/* ============================================================ */

function buildPromptLibrary() {
  const tabsEl = els.promptsTabsBusiness;
  const panelsEl = els.promptsPanelsBusiness;
  if (!tabsEl || !panelsEl) return;
  PROMPT_CATEGORIES.forEach((cat, i) => {
    const isFirst = i === 0;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'prompt-tab' + (isFirst ? ' is-active' : '');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', isFirst ? 'true' : 'false');
    tab.setAttribute('data-cat', cat.id);
    tab.textContent = cat.label;
    tab.addEventListener('click', () => activatePromptCategory(cat.id));
    tabsEl.appendChild(tab);

    const panel = document.createElement('div');
    panel.className = 'prompts-grid' + (isFirst ? '' : ' hidden');
    panel.setAttribute('data-cat-panel', cat.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-label', cat.label);
    cat.prompts.forEach((p) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'prompt-pill';
      pill.textContent = p;
      pill.addEventListener('click', () => fillTaskFromPrompt(p));
      panel.appendChild(pill);
    });
    panelsEl.appendChild(panel);
  });
}

function activatePromptCategory(id) {
  document.querySelectorAll('#view-input-business [data-cat]').forEach((t) => {
    const active = t.getAttribute('data-cat') === id;
    t.classList.toggle('is-active', active);
    t.setAttribute('aria-selected', active ? 'true' : 'false');
  });
  document.querySelectorAll('#view-input-business [data-cat-panel]').forEach((p) => {
    p.classList.toggle('hidden', p.getAttribute('data-cat-panel') !== id);
  });
}

function fillTaskFromPrompt(text) {
  els.taskInput.value = text;
  els.taskInput.focus();
  els.taskInput.setSelectionRange(text.length, text.length);
}

function applySocialPromptFields(fields) {
  for (const [key, value] of Object.entries(fields)) {
    const elKey = SOCIAL_FIELD_MAP[key];
    const el = elKey && els[elKey];
    if (el) el.value = value;
  }
}

function buildSocialPromptLibrary() {
  const tabsEl = els.socialPromptsTabs;
  const panelsEl = els.socialPromptsPanels;
  if (!tabsEl || !panelsEl) return;
  SOCIAL_PROMPT_CATEGORIES.forEach((cat, i) => {
    const isFirst = i === 0;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'prompt-tab' + (isFirst ? ' is-active' : '');
    tab.setAttribute('role', 'tab');
    tab.setAttribute('data-social-cat', cat.id);
    tab.textContent = cat.label;
    tab.addEventListener('click', () => activateSocialCategory(cat.id));
    tabsEl.appendChild(tab);

    const panel = document.createElement('div');
    panel.className = 'prompts-grid' + (isFirst ? '' : ' hidden');
    panel.setAttribute('data-social-cat-panel', cat.id);
    cat.prompts.forEach((p) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'prompt-pill';
      pill.textContent = p.text;
      pill.addEventListener('click', () => {
        applySocialPromptFields(p.fields);
        if (els.socialTopicNotes) els.socialTopicNotes.focus({ preventScroll: true });
      });
      panel.appendChild(pill);
    });
    panelsEl.appendChild(panel);
  });
}

function activateSocialCategory(id) {
  document.querySelectorAll('[data-social-cat]').forEach((t) => {
    t.classList.toggle('is-active', t.getAttribute('data-social-cat') === id);
  });
  document.querySelectorAll('[data-social-cat-panel]').forEach((p) => {
    p.classList.toggle('hidden', p.getAttribute('data-social-cat-panel') !== id);
  });
}

/* ============================================================ */
/*                       HEALTH POLLING                          */
/* ============================================================ */

let backendUp = null;
let openaiKeyConfigured = null;

function setBackendStatus(up) {
  if (backendUp === up) return;
  backendUp = up;
  els.backendPill.classList.remove('is-up', 'is-down', 'is-unknown');
  if (up) {
    els.backendPill.classList.add('is-up');
    els.backendLabel.textContent = 'Backend online';
    hide(els.backendDownBanner);
  } else {
    els.backendPill.classList.add('is-down');
    els.backendLabel.textContent = 'Backend offline';
    show(els.backendDownBanner);
  }
}

function setOpenAIKeyState(configured) {
  if (openaiKeyConfigured === configured) return;
  openaiKeyConfigured = configured;
  if (configured) {
    hide(els.openaiMissingBanner);
    if (els.runBtn) { els.runBtn.disabled = false; els.runBtn.title = ''; }
    if (els.socialRunBtn) { els.socialRunBtn.disabled = false; els.socialRunBtn.title = ''; }
  } else {
    show(els.openaiMissingBanner);
    if (els.runBtn) { els.runBtn.disabled = true; els.runBtn.title = 'Configure your Anthropic API key in Settings first.'; }
    if (els.socialRunBtn) { els.socialRunBtn.disabled = true; els.socialRunBtn.title = 'Configure your Anthropic API key in Settings first.'; }
  }
}

async function pollHealth() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`${BACKEND}/health`, { signal: ctrl.signal });
    clearTimeout(t);
    setBackendStatus(res.ok);
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      setOpenAIKeyState(!!data.anthropic_key_loaded);
      if (data.app_version) _applyVersion(data.app_version);
    }
  } catch (_) { setBackendStatus(false); }
}

// v6.9.10: the running version, readable without hunting — window title
// and the Settings header. One source: /health's app_version (the
// installer version the supervisor passed down; "dev" outside a build).
let _versionApplied = '';
function _applyVersion(v) {
  if (v === _versionApplied) return;
  _versionApplied = v;
  document.title = `Ridian Operator v${v}`;
  const el = document.getElementById('settings-version');
  if (el) el.textContent = `v${v}`;
}

function startHealthPolling() {
  pollHealth();
  setInterval(pollHealth, 5000);
}

/* ============================================================ */
/*                          WIRE UP                              */
/* ============================================================ */

// Legacy tools are intentionally available through one subordinate disclosure.
// Their forms and backend contracts remain unchanged during parity migration.
document.querySelectorAll('[data-legacy-mode]').forEach((button) => {
  button.addEventListener('click', () => {
    const mode = button.getAttribute('data-legacy-mode');
    if (mode === 'business' || mode === 'social' || mode === 'agentic' || mode === 'notebooklm') {
      setMode(mode);
      setWorkspaceView('input');
    }
  });
});

// Legacy welcome cards (retained defensively for older packaged markup).
document.querySelectorAll('.welcome-card').forEach((card) => {
  card.addEventListener('click', () => {
    const mode = card.getAttribute('data-mode');
    if (mode === 'business' || mode === 'social' || mode === 'agentic' || mode === 'notebooklm') {
      setMode(mode);
      setWorkspaceView('input');
    }
  });
});

// Sidebar mode buttons
if (els.sidebarModeBusiness) {
  els.sidebarModeBusiness.addEventListener('click', () => { setMode('business'); setWorkspaceView('input'); });
}
if (els.sidebarModeSocial) {
  els.sidebarModeSocial.addEventListener('click', () => { setMode('social'); setWorkspaceView('input'); });
}
if (els.sidebarModeAgentic) {
  els.sidebarModeAgentic.addEventListener('click', () => { setMode('agentic'); setWorkspaceView('input'); });
}
if (els.sidebarModeNotebooklm) {
  els.sidebarModeNotebooklm.addEventListener('click', () => { setMode('notebooklm'); setWorkspaceView('input'); });
}

// Workspace back arrow
if (els.workspaceBackBtn) {
  els.workspaceBackBtn.addEventListener('click', goBackToWelcome);
}

// Sidebar "Show hidden runs" disclosure toggle
if (els.sidebarHiddenToggle) {
  els.sidebarHiddenToggle.addEventListener('click', toggleHiddenRunsList);
}

// Sidebar Recent runs search — pure client-side filter; no backend call.
if (els.sidebarRunsSearch) {
  els.sidebarRunsSearch.addEventListener('input', () => {
    recentRunsSearch = els.sidebarRunsSearch.value || '';
    runsExpanded = false;
    renderRecentRuns();
  });
}

// Sidebar filter chips
document.querySelectorAll('[data-runs-filter]').forEach((chip) => {
  chip.addEventListener('click', () => {
    runsFilter = chip.getAttribute('data-runs-filter') || 'all';
    runsExpanded = false;
    renderRecentRuns();
  });
});

// Show more / Show less toggle
if (els.sidebarRunsShowMore) {
  els.sidebarRunsShowMore.addEventListener('click', () => {
    runsExpanded = !runsExpanded;
    renderRecentRuns();
  });
}

// Welcome tip dismiss (persistent via localStorage)
if (els.welcomeTipDismiss) {
  els.welcomeTipDismiss.addEventListener('click', dismissWelcomeTip);
}

// New Workflow button
if (els.sidebarNewWorkflowBtn) {
  els.sidebarNewWorkflowBtn.addEventListener('click', openWizard);
}

// Wizard option clicks (Step 1 → Step 2)
document.querySelectorAll('[data-wizard]').forEach((btn) => {
  btn.addEventListener('click', () => _wizardSelectOption(btn.getAttribute('data-wizard')));
});

// Wizard close + initial footer buttons (re-wired on each step transition)
const wizardCloseBtn = document.getElementById('wizard-close-btn');
if (wizardCloseBtn) wizardCloseBtn.addEventListener('click', closeWizard);
const wizardCancelBtn = document.getElementById('wizard-cancel-btn');
const wizardBlankBtn = document.getElementById('wizard-blank-btn');
if (wizardCancelBtn) wizardCancelBtn.addEventListener('click', closeWizard);
if (wizardBlankBtn) wizardBlankBtn.addEventListener('click', () => {
  closeWizard();
  startNewWorkflow(currentMode);
});

// Settings + Quick tips buttons
if (els.sidebarSettingsBtn) els.sidebarSettingsBtn.addEventListener('click', openSettings);
if (els.sidebarTipsBtn) els.sidebarTipsBtn.addEventListener('click', openTips);
if (els.tipsCloseBtn) els.tipsCloseBtn.addEventListener('click', closeTips);
if (els.tipsDoneBtn) els.tipsDoneBtn.addEventListener('click', closeTips);
if (els.tipsModal) {
  els.tipsModal.addEventListener('click', (e) => { if (e.target === els.tipsModal) closeTips(); });
}
if (els.settingsCloseBtn) els.settingsCloseBtn.addEventListener('click', closeSettings);
if (els.settingsCancelBtn) els.settingsCancelBtn.addEventListener('click', closeSettings);
if (els.settingsForm) {
  els.settingsForm.addEventListener('submit', saveSettings);
  // Any user edit arms the unsaved-changes guard ('input' covers typing,
  // 'change' covers selects and checkboxes).
  els.settingsForm.addEventListener('input', () => { _settingsDirty = true; });
  els.settingsForm.addEventListener('change', () => { _settingsDirty = true; });
}
if (els.settingsTestEmailBtn) els.settingsTestEmailBtn.addEventListener('click', testEmailSettings);
const _rootFolderTestBtn = document.getElementById('settings-root-folder-test-btn');
if (_rootFolderTestBtn) _rootFolderTestBtn.addEventListener('click', testRootFolderAccess);
// When the input changes, clear stale validation copy so the user isn't
// staring at a green "connected" line for a folder they just edited.
const _rootFolderInput = document.getElementById('settings-root-folder-input');
if (_rootFolderInput) _rootFolderInput.addEventListener('input', () => {
  const status = document.getElementById('settings-root-folder-status');
  if (status) { status.textContent = ''; status.classList.remove('is-ok', 'is-err', 'is-warn'); }
});
if (els.settingsModal) {
  els.settingsModal.addEventListener('click', (e) => { if (e.target === els.settingsModal) closeSettings(); });
}

// Business form
if (els.runBtn) els.runBtn.addEventListener('click', runWorkflow);
if (els.clearBtn) els.clearBtn.addEventListener('click', () => startNewWorkflow('business'));
if (els.exampleBtn) els.exampleBtn.addEventListener('click', () => { els.taskInput.value = EXAMPLE_TASK; els.taskInput.focus(); });
if (els.taskInput) {
  els.taskInput.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runWorkflow(); }
  });
}

// Social form
if (els.socialRunBtn) els.socialRunBtn.addEventListener('click', runSocialWorkflow);
if (els.socialClearBtn) els.socialClearBtn.addEventListener('click', () => startNewWorkflow('social'));

// Agentic Advances form
if (els.agenticRunBtn) els.agenticRunBtn.addEventListener('click', runAgenticAdvancesWorkflow);
if (els.agenticClearBtn) els.agenticClearBtn.addEventListener('click', () => startNewWorkflow('agentic'));
if (els.agenticSendEmailBtn) els.agenticSendEmailBtn.addEventListener('click', sendAgenticEmail);
if (els.agenticTopicFocus) {
  els.agenticTopicFocus.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runAgenticAdvancesWorkflow(); }
  });
}

// NotebookLM form
if (els.notebooklmRunBtn) els.notebooklmRunBtn.addEventListener('click', runNotebookLMWorkflow);
if (els.notebooklmClearBtn) els.notebooklmClearBtn.addEventListener('click', () => startNewWorkflow('notebooklm'));
if (els.notebooklmSendEmailBtn) els.notebooklmSendEmailBtn.addEventListener('click', sendNotebookLMEmail);
if (els.notebooklmSubject) {
  els.notebooklmSubject.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runNotebookLMWorkflow(); }
  });
}

// Panel back-to-review navigation
const panelBackBtn = document.getElementById('panel-back-btn');
if (panelBackBtn) panelBackBtn.addEventListener('click', () => showResultPanel('review-publish-card'));

// Thumbnail / image input
if (els.thumbnailSelectBtn && els.thumbnailFileInput) {
  els.thumbnailSelectBtn.addEventListener('click', () => els.thumbnailFileInput.click());
  els.thumbnailFileInput.addEventListener('change', () => {
    const file = els.thumbnailFileInput.files && els.thumbnailFileInput.files[0];
    if (file) handleThumbnailSelect(file);
  });
}
if (els.thumbnailClearBtn) els.thumbnailClearBtn.addEventListener('click', clearThumbnail);
if (els.socialTopicNotes) {
  els.socialTopicNotes.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runSocialWorkflow(); }
  });
}

// Email approval
if (els.sendEmailBtn) els.sendEmailBtn.addEventListener('click', sendApprovedEmail);

// Actions card (global)
if (els.actionOpenFolder) els.actionOpenFolder.addEventListener('click', openArtifactFolderAction);
if (els.actionCopyFolder) els.actionCopyFolder.addEventListener('click', copyArtifactFolderAction);
if (els.actionExportZip) els.actionExportZip.addEventListener('click', exportZipAction);
if (els.actionUploadDrive) els.actionUploadDrive.addEventListener('click', uploadArtifactsToDrive);
if (els.driveSuccessCopy) els.driveSuccessCopy.addEventListener('click', copyDriveLink);

// Google Drive (in Settings modal)
if (els.googleConnectBtn) els.googleConnectBtn.addEventListener('click', connectGoogleDrive);
if (els.googleDisconnectBtn) els.googleDisconnectBtn.addEventListener('click', disconnectGoogleDrive);

// Delegated handlers for per-card action buttons + audio buttons
if (els.resultPanelArea) {
  els.resultPanelArea.addEventListener('click', handleCardAction);
  els.resultPanelArea.addEventListener('click', handleAudioClick);
}

/* ============================================================ */
/*           DASHBOARD + MEMORY (Ridian Command Center)          */
/* ============================================================ */

async function loadDashboard() {
  try {
    const res = await fetch(`${BACKEND}/dashboard`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderDashboard(data);
  } catch (err) {
    debugLog('dashboard.load_failed', { error: err && err.message });
  }
}

function _iconForTarget(target) {
  if (!target) return '→';
  if (target === 'wizard') return '✦';
  if (target.startsWith('memory:')) return 'M';
  if (target.startsWith('run:')) return '▶';
  return '→';
}

function _ctaLabelForTarget(target) {
  if (!target) return 'Open';
  if (target === 'wizard') return 'Open wizard';
  if (target === 'memory:contacts') return 'Open contacts';
  if (target === 'memory:brand') return 'Open brand';
  if (target === 'memory:facts') return 'Open facts';
  if (target === 'memory:follow-ups') return 'Open follow-ups';
  if (target === 'memory:decisions') return 'Open decisions';
  if (target.startsWith('memory:')) return 'Open memory';
  if (target.startsWith('run:')) return 'Open run';
  return 'Open';
}

function _statusLineFor(data) {
  const counts = data.memory_counts || {};
  const open = (data.open_follow_ups || []).length;
  const recent = (data.recent_runs || []).length;
  const memoryEmpty = !(counts.contacts || counts.facts || counts.decisions || counts.brand_voices);

  if (memoryEmpty && recent === 0) {
    return "Welcome back. Set up your context, then launch your first workflow when you're ready.";
  }
  if (open > 0) {
    return `${open} follow-up${open === 1 ? '' : 's'} need attention. Pick one below or jump into recent work.`;
  }
  if (recent > 0) {
    return "Inbox is clear. Pick up where you left off or launch something new.";
  }
  return "All caught up. Ready when you are.";
}

function _renderFocus(actions, data) {
  const body = document.getElementById('dashboard-focus-body');
  const meta = document.getElementById('dashboard-focus-meta');
  if (!body) return;
  body.innerHTML = '';

  if (!actions || !actions.length) {
    if (meta) meta.textContent = '';
    const block = document.createElement('div');
    block.className = 'dashboard-focus-allclear';
    block.innerHTML = `
      <span class="dashboard-focus-allclear-icon" aria-hidden="true">✓</span>
      <span class="dashboard-focus-allclear-text">
        <span class="dashboard-focus-allclear-title">You're all caught up.</span>
        <span class="dashboard-focus-allclear-hint">Use Quick launch below to start something new.</span>
      </span>
    `;
    body.appendChild(block);
    return;
  }

  if (meta) meta.textContent = `${actions.length} suggestion${actions.length === 1 ? '' : 's'}`;

  const primary = actions[0];
  const primaryRow = document.createElement('div');
  primaryRow.className = 'dashboard-focus-primary';
  const primaryText = document.createElement('div');
  primaryText.className = 'dashboard-focus-primary-text';
  primaryText.innerHTML = `
    <span class="dashboard-focus-primary-label">${escapeHtml(primary.label || '')}</span>
    ${primary.hint ? `<span class="dashboard-focus-primary-hint">${escapeHtml(primary.hint)}</span>` : ''}
  `;
  const primaryCta = document.createElement('button');
  primaryCta.type = 'button';
  primaryCta.className = 'dashboard-focus-primary-cta';
  primaryCta.textContent = _ctaLabelForTarget(primary.target) + ' →';
  primaryCta.addEventListener('click', () => _handleDashboardActionTarget(primary.target));
  primaryRow.appendChild(primaryText);
  primaryRow.appendChild(primaryCta);
  body.appendChild(primaryRow);

  const rest = actions.slice(1, 4);
  if (rest.length) {
    const secondaries = document.createElement('div');
    secondaries.className = 'dashboard-focus-secondaries';
    rest.forEach((a) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dashboard-focus-secondary';
      btn.innerHTML = `
        <span class="dashboard-focus-secondary-icon" aria-hidden="true">${escapeHtml(_iconForTarget(a.target))}</span>
        <span class="dashboard-focus-secondary-body">
          <span class="dashboard-focus-secondary-label">${escapeHtml(a.label || '')}</span>
          ${a.hint ? `<span class="dashboard-focus-secondary-hint">${escapeHtml(a.hint)}</span>` : ''}
        </span>
        <span class="dashboard-focus-secondary-chevron" aria-hidden="true">→</span>
      `;
      btn.addEventListener('click', () => _handleDashboardActionTarget(a.target));
      secondaries.appendChild(btn);
    });
    body.appendChild(secondaries);
  }
}

function _renderFollowUps(items) {
  const fuEl = document.getElementById('dashboard-follow-ups');
  const metaEl = document.getElementById('dashboard-followups-meta');
  if (!fuEl) return;
  fuEl.innerHTML = '';
  const list = items || [];
  if (metaEl) metaEl.textContent = list.length ? `${list.length} open` : 'All clear';

  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'dashboard-empty';
    li.textContent = "Your follow-up list is clear. Add one when you need to remember a next step.";
    fuEl.appendChild(li);
    return;
  }

  list.slice(0, 6).forEach((f) => {
    const li = document.createElement('li');
    li.className = 'dashboard-follow-up-item';
    const meta = [f.who, f.due_iso].filter(Boolean).join(' · ');
    li.innerHTML = `
      <span class="dashboard-follow-up-check" aria-hidden="true"></span>
      <span class="dashboard-follow-up-item-text">
        <span class="dashboard-follow-up-what">${escapeHtml(f.what || '')}</span>
        ${meta ? `<span class="dashboard-follow-up-meta">${escapeHtml(meta)}</span>` : ''}
      </span>
    `;
    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'dashboard-follow-up-done';
    doneBtn.textContent = 'Mark done';
    doneBtn.setAttribute('aria-label', `Mark follow-up done: ${f.what || ''}`);
    doneBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      markFollowUpDone(f.id);
    });
    li.appendChild(doneBtn);
    fuEl.appendChild(li);
  });

  if (list.length > 6) {
    const more = document.createElement('li');
    more.className = 'dashboard-empty';
    more.textContent = `+${list.length - 6} more — open Edit memory to see all.`;
    fuEl.appendChild(more);
  }
}

function _renderRecent(items) {
  const recentEl = document.getElementById('dashboard-recent');
  const metaEl = document.getElementById('dashboard-recent-meta');
  if (!recentEl) return;
  recentEl.innerHTML = '';
  const list = (items || []).slice(0, 6);
  if (metaEl) metaEl.textContent = list.length ? `Last ${list.length}` : '';

  if (!list.length) {
    const li = document.createElement('li');
    li.className = 'dashboard-empty';
    li.textContent = "Nothing yet. Use Quick launch above to start your first workflow.";
    recentEl.appendChild(li);
    return;
  }

  list.forEach((r) => {
    const li = document.createElement('li');
    li.className = 'dashboard-recent-item';
    let channel, icon;
    if (r.workflow === 'social') { channel = r.channel || 'Social'; icon = 'S'; }
    else if (r.workflow === 'agentic') { channel = 'Agentic Brief'; icon = 'A'; }
    else if (r.workflow === 'notebooklm') { channel = 'NotebookLM'; icon = 'N'; }
    else if (r.workflow === 'operator') { channel = 'Operator'; icon = 'O'; }
    else { channel = 'Business'; icon = 'B'; }
    const title = prettifyRunName(r.name || '');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dashboard-recent-item-button';
    btn.innerHTML = `
      <span class="dashboard-recent-item-icon" aria-hidden="true">${icon}</span>
      <span class="dashboard-recent-item-text">
        <span class="dashboard-recent-item-title">${escapeHtml(title)}</span>
        <span class="dashboard-recent-item-meta">${escapeHtml(channel)} · ${escapeHtml(fmtDateShort(r.mtime_iso))}</span>
      </span>
      <span class="dashboard-recent-item-chevron" aria-hidden="true">→</span>
    `;
    btn.addEventListener('click', () => openProjectFromSidebar(r));
    li.appendChild(btn);
    recentEl.appendChild(li);
  });
}

function _renderContext(counts) {
  const map = {
    contacts: counts.contacts || 0,
    brand_voices: counts.brand_voices || 0,
    facts: counts.facts || 0,
    decisions: counts.decisions || 0,
    open_follow_ups: counts.open_follow_ups || 0,
  };
  Object.keys(map).forEach((k) => {
    const el = document.querySelector(`[data-count="${k}"]`);
    if (el) el.textContent = String(map[k]);
  });

  // Show the "memory is empty" friendly explainer only when nothing is set.
  const emptyEl = document.getElementById('dashboard-context-empty');
  const memoryEmpty = !(
    map.contacts || map.facts || map.decisions || map.brand_voices || map.open_follow_ups
  );
  if (emptyEl) {
    if (memoryEmpty) emptyEl.removeAttribute('hidden');
    else emptyEl.setAttribute('hidden', '');
  }

  // Wire each context row to open the matching memory tab.
  document.querySelectorAll('[data-ctx-target]').forEach((row) => {
    if (row.dataset.ctxWired === 'true') return;
    row.dataset.ctxWired = 'true';
    row.setAttribute('role', 'button');
    row.setAttribute('tabindex', '0');
    const tab = row.getAttribute('data-ctx-target');
    const open = () => openMemoryModal(tab);
    row.addEventListener('click', open);
    row.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

function renderDashboard(data) {
  const todayEl = document.getElementById('dashboard-today');
  if (todayEl) todayEl.textContent = data.today || '';

  const statusEl = document.getElementById('dashboard-status-line');
  if (statusEl) statusEl.textContent = _statusLineFor(data);

  _renderFocus(data.suggested_next_actions || [], data);
  _renderFollowUps(data.open_follow_ups || []);
  _renderRecent(data.recent_runs || []);
  _renderContext(data.memory_counts || {});
}

function _handleQuickLaunch(key) {
  if (!key) return;
  if (key === 'new-business') { startNewWorkflow('business'); return; }
  if (key === 'new-social') { startNewWorkflow('social'); return; }
  if (key === 'agentic-brief') { startNewWorkflow('agentic'); return; }
  if (key === 'notebooklm') { startNewWorkflow('notebooklm'); return; }
  if (key === 'open-wizard') { openWizard(); return; }
  if (key === 'add-contact') { openMemoryModal('contacts'); return; }
  if (key === 'add-follow-up') { openMemoryModal('follow-ups'); return; }
  if (key === 'edit-memory') { openMemoryModal('contacts'); return; }
}

async function markFollowUpDone(id) {
  if (!id) return;
  try {
    const res = await fetch(`${BACKEND}/memory/follow-ups/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'done' }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await loadDashboard();
  } catch (err) {
    debugLog('follow_up.mark_done_failed', { error: err && err.message });
  }
}

function _handleDashboardActionTarget(target) {
  if (!target) return;
  if (target === 'wizard') {
    openWizard();
  } else if (target.startsWith('workflow:')) {
    const mode = target.split(':')[1];
    if (mode === 'agentic' || mode === 'notebooklm' || mode === 'business' || mode === 'social') {
      startNewWorkflow(mode);
    }
  } else if (target.startsWith('memory:')) {
    const tab = target.split(':')[1];
    openMemoryModal(tab);
  } else if (target.startsWith('run:')) {
    const folder = target.slice(4);
    if (folder) openProjectFromSidebar({ artifact_folder: folder });
  }
}

/* ---------- Memory modal ---------- */

let memoryActiveTab = 'contacts';

function openMemoryModal(tab) {
  const modal = document.getElementById('memory-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  document.addEventListener('keydown', _handleMemoryKeydown);
  if (tab) _switchMemoryTab(tab);
  else _switchMemoryTab(memoryActiveTab);
}

function closeMemoryModal() {
  const modal = document.getElementById('memory-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', _handleMemoryKeydown);
  loadDashboard(); // refresh counts after possible edits
}

function _handleMemoryKeydown(e) {
  if (e.key === 'Escape') { e.preventDefault(); closeMemoryModal(); }
}

function _switchMemoryTab(tab) {
  memoryActiveTab = tab;
  document.querySelectorAll('[data-memory-tab]').forEach((t) => {
    t.classList.toggle('is-active', t.getAttribute('data-memory-tab') === tab);
  });
  document.querySelectorAll('[data-memory-panel]').forEach((p) => {
    p.classList.toggle('hidden', p.getAttribute('data-memory-panel') !== tab);
  });
  if (tab === 'contacts') loadMemoryContacts();
  else if (tab === 'profile') loadMemoryProfile();
  else if (tab === 'brand') loadMemoryBrand();
  else if (tab === 'facts') loadMemoryFacts();
  else if (tab === 'follow-ups') loadMemoryFollowUps();
  else if (tab === 'decisions') loadMemoryDecisions();
}

async function loadMemoryProfile() {
  try {
    const res = await fetch(`${BACKEND}/memory/profile`);
    const profile = await res.json();
    document.querySelectorAll('[data-profile]').forEach((el) => {
      const field = el.getAttribute('data-profile');
      el.value = profile[field] || '';
    });
  } catch (err) {
    _setMemoryStatus('Could not load profile.', 'err');
  }
}

async function saveProfileForm(e) {
  if (e) e.preventDefault();
  const payload = {};
  document.querySelectorAll('[data-profile]').forEach((el) => {
    payload[el.getAttribute('data-profile')] = (el.value || '').trim();
  });
  _setMemoryStatus('Saving profile…');
  try {
    const res = await fetch(`${BACKEND}/memory/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    _setMemoryStatus('Profile saved. Every operation now uses this context.', 'ok');
  } catch (err) {
    _setMemoryStatus(`Could not save profile: ${err.message || err}`, 'err');
  }
}

function _setMemoryStatus(text, kind) {
  const el = document.getElementById('memory-status');
  if (!el) return;
  el.textContent = text || '';
  el.className = 'modal-status';
  if (kind === 'ok') el.classList.add('is-ok');
  if (kind === 'err') el.classList.add('is-err');
}

async function loadMemoryContacts() {
  const listEl = document.getElementById('memory-contacts-list');
  if (!listEl) return;
  try {
    const res = await fetch(`${BACKEND}/memory/contacts`);
    const data = await res.json();
    const items = (data && data.contacts) || [];
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<li class="memory-empty">No contacts yet.</li>';
      return;
    }
    items.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'memory-list-item';
      const meta = [c.role, c.company, c.email, c.phone].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="memory-list-item-text">
          <span class="memory-list-item-title">${escapeHtml(c.name || '(no name)')}</span>
          ${meta ? `<span class="memory-list-item-meta">${escapeHtml(meta)}</span>` : ''}
          ${c.notes ? `<span class="memory-list-item-meta">${escapeHtml(c.notes)}</span>` : ''}
        </span>
        <span class="memory-list-item-actions"></span>
      `;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'memory-delete-btn';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deleteMemoryEntry('contacts', c.id, loadMemoryContacts));
      li.querySelector('.memory-list-item-actions').appendChild(del);
      listEl.appendChild(li);
    });
  } catch (err) {
    _setMemoryStatus('Could not load contacts.', 'err');
  }
}

async function loadMemoryFacts() {
  const listEl = document.getElementById('memory-facts-list');
  if (!listEl) return;
  try {
    const res = await fetch(`${BACKEND}/memory/facts`);
    const data = await res.json();
    const items = (data && data.facts) || [];
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<li class="memory-empty">No facts yet.</li>';
      return;
    }
    items.forEach((f) => {
      const li = document.createElement('li');
      li.className = 'memory-list-item';
      const meta = [f.topic, f.source].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="memory-list-item-text">
          <span class="memory-list-item-title">${escapeHtml(f.fact || '')}</span>
          ${meta ? `<span class="memory-list-item-meta">${escapeHtml(meta)}</span>` : ''}
        </span>
        <span class="memory-list-item-actions"></span>
      `;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'memory-delete-btn';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deleteMemoryEntry('facts', f.id, loadMemoryFacts));
      li.querySelector('.memory-list-item-actions').appendChild(del);
      listEl.appendChild(li);
    });
  } catch (err) {
    _setMemoryStatus('Could not load facts.', 'err');
  }
}

async function loadMemoryFollowUps() {
  const listEl = document.getElementById('memory-follow-ups-list');
  if (!listEl) return;
  try {
    const res = await fetch(`${BACKEND}/memory/follow-ups`);
    const data = await res.json();
    const items = (data && data.follow_ups) || [];
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<li class="memory-empty">No follow-ups yet.</li>';
      return;
    }
    items.forEach((f) => {
      const li = document.createElement('li');
      li.className = 'memory-list-item';
      const meta = [f.who, f.due_iso, f.status === 'done' ? '✓ done' : 'open'].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="memory-list-item-text">
          <span class="memory-list-item-title">${escapeHtml(f.what || '')}</span>
          ${meta ? `<span class="memory-list-item-meta">${escapeHtml(meta)}</span>` : ''}
        </span>
        <span class="memory-list-item-actions"></span>
      `;
      const actions = li.querySelector('.memory-list-item-actions');
      if (f.status !== 'done') {
        const doneBtn = document.createElement('button');
        doneBtn.type = 'button';
        doneBtn.className = 'memory-delete-btn';
        doneBtn.textContent = 'Mark done';
        doneBtn.addEventListener('click', async () => {
          await fetch(`${BACKEND}/memory/follow-ups/${encodeURIComponent(f.id)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'done' }),
          });
          loadMemoryFollowUps();
        });
        actions.appendChild(doneBtn);
      }
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'memory-delete-btn';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deleteMemoryEntry('follow-ups', f.id, loadMemoryFollowUps));
      actions.appendChild(del);
      listEl.appendChild(li);
    });
  } catch (err) {
    _setMemoryStatus('Could not load follow-ups.', 'err');
  }
}

async function loadMemoryDecisions() {
  const listEl = document.getElementById('memory-decisions-list');
  if (!listEl) return;
  try {
    const res = await fetch(`${BACKEND}/memory/decisions`);
    const data = await res.json();
    const items = (data && data.decisions) || [];
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.innerHTML = '<li class="memory-empty">No decisions logged yet.</li>';
      return;
    }
    items.forEach((d) => {
      const li = document.createElement('li');
      li.className = 'memory-list-item';
      const meta = [d.date_iso, d.context].filter(Boolean).join(' · ');
      li.innerHTML = `
        <span class="memory-list-item-text">
          <span class="memory-list-item-title">${escapeHtml(d.decision || '')}</span>
          ${meta ? `<span class="memory-list-item-meta">${escapeHtml(meta)}</span>` : ''}
        </span>
        <span class="memory-list-item-actions"></span>
      `;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'memory-delete-btn';
      del.textContent = 'Delete';
      del.addEventListener('click', () => deleteMemoryEntry('decisions', d.id, loadMemoryDecisions));
      li.querySelector('.memory-list-item-actions').appendChild(del);
      listEl.appendChild(li);
    });
  } catch (err) {
    _setMemoryStatus('Could not load decisions.', 'err');
  }
}

async function loadMemoryBrand() {
  try {
    const res = await fetch(`${BACKEND}/memory/brand`);
    const brand = await res.json();
    document.querySelectorAll('[data-brand]').forEach((el) => {
      const [section, field] = el.getAttribute('data-brand').split('.');
      const val = (brand[section] && brand[section][field]) || '';
      if (field === 'do' || field === 'avoid') {
        el.value = Array.isArray(val) ? val.join(', ') : '';
      } else {
        el.value = val || '';
      }
    });
  } catch (err) {
    _setMemoryStatus('Could not load brand.', 'err');
  }
}

async function saveBrandForm(e) {
  if (e) e.preventDefault();
  const payload = { ridian: {}, open_gulf: {}, buns: {} };
  document.querySelectorAll('[data-brand]').forEach((el) => {
    const [section, field] = el.getAttribute('data-brand').split('.');
    if (field === 'do' || field === 'avoid') {
      payload[section][field] = el.value.split(',').map((s) => s.trim()).filter(Boolean);
    } else {
      payload[section][field] = el.value;
    }
  });
  try {
    const res = await fetch(`${BACKEND}/memory/brand`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    _setMemoryStatus('Brand saved.', 'ok');
    setTimeout(() => _setMemoryStatus(''), 2000);
  } catch (err) {
    _setMemoryStatus('Could not save brand.', 'err');
  }
}

async function deleteMemoryEntry(kind, id, reload) {
  if (!id) return;
  if (!window.confirm('Delete this entry?')) return;
  try {
    const res = await fetch(`${BACKEND}/memory/${kind}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (typeof reload === 'function') reload();
  } catch (err) {
    _setMemoryStatus('Could not delete.', 'err');
  }
}

function _wireMemoryForms() {
  const contactForm = document.getElementById('memory-contact-form');
  if (contactForm) contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(contactForm);
    const payload = Object.fromEntries(fd.entries());
    if (!payload.name && !payload.email) { _setMemoryStatus('Name or email required.', 'err'); return; }
    try {
      const res = await fetch(`${BACKEND}/memory/contacts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      contactForm.reset();
      _setMemoryStatus('Contact added.', 'ok');
      setTimeout(() => _setMemoryStatus(''), 1500);
      loadMemoryContacts();
    } catch (err) { _setMemoryStatus('Could not add contact.', 'err'); }
  });

  const factForm = document.getElementById('memory-fact-form');
  if (factForm) factForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(factForm);
    const payload = Object.fromEntries(fd.entries());
    if (!payload.fact) { _setMemoryStatus('Fact required.', 'err'); return; }
    try {
      const res = await fetch(`${BACKEND}/memory/facts`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      factForm.reset();
      _setMemoryStatus('Fact added.', 'ok');
      setTimeout(() => _setMemoryStatus(''), 1500);
      loadMemoryFacts();
    } catch (err) { _setMemoryStatus('Could not add fact.', 'err'); }
  });

  const fuForm = document.getElementById('memory-follow-up-form');
  if (fuForm) fuForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(fuForm);
    const payload = Object.fromEntries(fd.entries());
    if (!payload.what) { _setMemoryStatus('What is required.', 'err'); return; }
    try {
      const res = await fetch(`${BACKEND}/memory/follow-ups`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      fuForm.reset();
      _setMemoryStatus('Follow-up added.', 'ok');
      setTimeout(() => _setMemoryStatus(''), 1500);
      loadMemoryFollowUps();
    } catch (err) { _setMemoryStatus('Could not add follow-up.', 'err'); }
  });

  const decForm = document.getElementById('memory-decision-form');
  if (decForm) decForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(decForm);
    const payload = Object.fromEntries(fd.entries());
    if (!payload.decision) { _setMemoryStatus('Decision required.', 'err'); return; }
    try {
      const res = await fetch(`${BACKEND}/memory/decisions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      decForm.reset();
      _setMemoryStatus('Decision logged.', 'ok');
      setTimeout(() => _setMemoryStatus(''), 1500);
      loadMemoryDecisions();
    } catch (err) { _setMemoryStatus('Could not log decision.', 'err'); }
  });

  const brandForm = document.getElementById('memory-brand-form');
  if (brandForm) brandForm.addEventListener('submit', saveBrandForm);
  const profileForm = document.getElementById('memory-profile-form');
  if (profileForm) profileForm.addEventListener('submit', saveProfileForm);
}

// Wire memory tabs + close button
document.querySelectorAll('[data-memory-tab]').forEach((tab) => {
  tab.addEventListener('click', () => _switchMemoryTab(tab.getAttribute('data-memory-tab')));
});
const memoryCloseBtn = document.getElementById('memory-close-btn');
if (memoryCloseBtn) memoryCloseBtn.addEventListener('click', closeMemoryModal);

// Dashboard buttons
if (els.sidebarDashboardBtn) {
  els.sidebarDashboardBtn.addEventListener('click', () => setWorkspaceView('welcome'));
}
const dashEditMemoryBtn = document.getElementById('dashboard-edit-memory-btn');
if (dashEditMemoryBtn) dashEditMemoryBtn.addEventListener('click', () => openMemoryModal('contacts'));
const dashAddFollowUpBtn = document.getElementById('dashboard-add-follow-up-btn');
if (dashAddFollowUpBtn) dashAddFollowUpBtn.addEventListener('click', () => openMemoryModal('follow-ups'));
const dashNewWorkflowBtn = document.getElementById('dashboard-new-workflow-btn');
if (dashNewWorkflowBtn) dashNewWorkflowBtn.addEventListener('click', () => openWizard());

// Quick Launch row
document.querySelectorAll('[data-ql]').forEach((btn) => {
  btn.addEventListener('click', () => _handleQuickLaunch(btn.getAttribute('data-ql')));
});

_wireMemoryForms();

/* ============================================================ */
/*                       INITIAL LOAD                            */
/* ============================================================ */

buildPromptLibrary();
buildSocialPromptLibrary();
wireCopyButtons();
startHealthPolling();
loadGoogleStatus();
loadRecentRunsFromBackend();
setMode('business');
setWorkspaceView('welcome');

// Load saved theme on startup. The bootstrap above already applied the
// localStorage-cached value synchronously, so this fetch only refines the
// theme if the backend disagrees. If the backend is unreachable we keep
// whatever the bootstrap chose — do NOT fall back to 'system' and wipe the
// user's saved preference.
fetch(`${BACKEND}/settings`).then(r => r.ok ? r.json() : null).then(data => {
  if (data) { cachedSettings = data; if (data.appearance) applyTheme(data.appearance); }
}).catch(() => { /* keep the bootstrap theme */ });


/* ============================================================ */
/*               OPERATOR v1 — natural-command surface          */
/* ============================================================ */
/*
 * SSE protocol (from /operations/run):
 *   start    | step | artifact | message | error | complete | end
 *
 * Streams via fetch + ReadableStream (EventSource doesn't allow POST).
 */

const OPERATOR = {
  form:           document.getElementById('operator-form'),
  command:        document.getElementById('operator-command'),
  // Conversational thread (Phase 1): frozen past turns + the live current turn.
  scroll:         document.getElementById('operator-scroll'),
  thread:         document.getElementById('operator-thread'),
  live:           document.getElementById('operator-live'),
  runBtn:         document.getElementById('operator-run-btn'),
  cancelBtn:      document.getElementById('operator-cancel-btn'),
  elapsed:        document.getElementById('operator-elapsed'),
  active:         document.getElementById('operator-active'),
  statusDot:      document.getElementById('operator-active-status-dot'),
  statusLabel:    document.getElementById('operator-active-status-label'),
  folder:         document.getElementById('operator-active-folder'),
  timeline:       document.getElementById('operator-timeline'),
  artifactsCard:  document.getElementById('operator-artifacts-card'),
  artifactsList:  document.getElementById('operator-artifacts-list'),
  audioPlayer:    document.getElementById('operator-audio-player'),
  audio:          document.getElementById('operator-audio'),
  audioName:      document.getElementById('operator-audio-name'),
  errors:         document.getElementById('operator-errors'),
  status:         document.getElementById('operator-actions-status'),
  openFolderBtn:  document.getElementById('operator-open-folder'),
  uploadDriveBtn: document.getElementById('operator-upload-drive'),
  emailMeBtn:     document.getElementById('operator-email-me'),
  // v1.2: memory proposals panel
  proposalsPanel:    document.getElementById('operator-proposals'),
  proposalsList:     document.getElementById('operator-proposals-list'),
  proposalsConfirmAll: document.getElementById('operator-proposals-confirm-all'),
  proposalsDismissAll: document.getElementById('operator-proposals-dismiss-all'),
  proposalsStatus:   document.getElementById('operator-proposals-status'),
};

const operatorState = {
  abortController: null,
  active: null,        // { id, artifact_folder, command, intent }
  finalRecord: null,   // populated on 'complete'
  artifacts: [],
  elapsedTimer: null,
  elapsedStart: null,
  drive: null,         // { drive_path, drive_folder_url, uploaded_files }  set after a successful upload
  proposals: [],       // v1.2: planner-proposed memory updates awaiting user decision
  receipt: '',         // v1.7: the planner's final receipt text (shown + spoken)
  answerMode: null,    // v2.7: {opId, question} — composer sends an ANSWER while set
};

function _opSetStatus(text, kind) {
  if (!OPERATOR.status) return;
  OPERATOR.status.textContent = text || '';
  OPERATOR.status.className = 'operator-actions-status';
  if (kind === 'ok') OPERATOR.status.classList.add('is-ok');
  if (kind === 'err') OPERATOR.status.classList.add('is-err');
}

function _opSetRunning(running) {
  operatorState.running = running;
  if (OPERATOR.runBtn) {
    // Icon button — don't overwrite the SVG; reflect state via class + label.
    OPERATOR.runBtn.classList.toggle('is-running', running);
    OPERATOR.runBtn.setAttribute('aria-label', running ? 'Running…' : 'Send');
  }
  if (OPERATOR.cancelBtn) OPERATOR.cancelBtn.classList.toggle('hidden', !running);
  // v7.8: a run that finished leaves no stale Recording… behind.
  if (!running) _opMicSync();
  // v3.6: "Continue in background" rides only while a run is in flight.
  const bgBtn = document.getElementById('operator-background-btn');
  if (bgBtn) bgBtn.classList.toggle('hidden', !running);
  _opUpdateSendEnabled();
}

// The send arrow is enabled only when there's text AND no run is in flight
// (standard chat behavior — greyed when the field is empty).
function _opUpdateSendEnabled() {
  if (!OPERATOR.runBtn) return;
  const hasText = !!(OPERATOR.command && OPERATOR.command.value.trim());
  const locked = !!(OPERATOR.command && OPERATOR.command.disabled);
  const running = sovereignUI?.active ? sovereignUI.busy : operatorState.running;
  OPERATOR.runBtn.disabled = !!running || !hasText || locked;
}

// v2.7: composer state is scoped to its chat. Reset on every navigation
// boundary (New chat, loading a thread) so drafts + the ↑/↓ history-walk
// scratch state can never leak across chats and fuse with later input.
const _COMPOSER_PLACEHOLDER =
  (OPERATOR.command && OPERATOR.command.getAttribute('placeholder')) || '';

function _opResetComposer() {
  if (OPERATOR.command) {
    OPERATOR.command.value = '';
    OPERATOR.command.setAttribute('placeholder', _COMPOSER_PLACEHOLDER);
  }
  _cmdHistoryIdx = -1;
  _cmdHistoryDraft = '';
  sovereignUI?.resetComposer();
  _opUpdateSendEnabled();
}

// Answer mode is EXPLICIT: the chip shows exactly what the next send does.
// Armed when a live needs_input arrives; cleared on dispatch, dismissal, or
// any navigation. Never armed for rehydrated (dead-session) questions.
// One input, context-aware: arming also puts the question into the composer
// placeholder; disarming restores the normal prompt and clears the options
// row, so ALL the question furniture keys off this one state.
function _opSetAnswerMode(mode) {
  operatorState.answerMode = mode || null;
  const chip = document.getElementById('operator-answer-chip');
  const label = document.getElementById('operator-answer-chip-text');
  const q = mode ? (mode.question || '').replace(/\s+/g, ' ').trim() : '';
  // v4.8: signature-matched approvals (invoice preview, research plan) can
  // ONLY be answered by the declared buttons — typing looked live but a
  // submit silently no-oped. Lock the composer and say so, instead.
  const lock = !!(mode && mode.buttonsOnly);
  if (chip && label) {
    if (mode) {
      label.textContent = (lock ? 'Approval needed: ' : 'Answering: ')
        + (q.length > 70 ? q.slice(0, 67) + '…' : q);
      chip.classList.remove('hidden');
    } else {
      chip.classList.add('hidden');
    }
  }
  if (OPERATOR.command && !sovereignUI?.active) {
    OPERATOR.command.disabled = lock;
    // v6.7: the composer NEVER carries the question text — not as a value
    // and not as a question-length placeholder that reads as prefilled
    // content. The question lives in the chip and the pending strip.
    OPERATOR.command.setAttribute(
      'placeholder',
      lock ? 'Use the buttons below to approve or cancel.'
           : (mode ? 'Type your answer…' : _COMPOSER_PLACEHOLDER),
    );
  }
  _opRenderPendingStrip(mode);
  _opUpdateSendEnabled();
  if (!mode) _opHideOptionsRow();
}

/* v6.7: a pending question's answer is usually short (a number, a name, a
   choice). A long imperative sentence is far more likely a NEW task — ask
   instead of silently consuming it. Deterministic heuristic, UI-level only:
   the backend gates remain the real protection either way. */
function _opLooksLikeNewTask(text) {
  const t = (text || '').trim();
  if (/^\[\[qbo-item:/.test(t)) return false;   // catalog-button prefill
  const imperative = /^(create|make|build|draft|write|research|invoice|add|update|merge|delete|remove|restore|export|send|list|show|prep|triage|schedule|run)\b/i;
  return imperative.test(t) && t.length >= 40;
}

function _opShowPendingDecision(command) {
  const decision = document.getElementById('operator-pending-decision');
  operatorState.pendingDecisionText = command;
  if (decision) decision.classList.remove('hidden');
  _opSetStatus('That reads like a new task — choose below whether it answers '
               + 'the pending question or starts fresh.', 'err');
}

async function _opCancelPendingTask() {
  const opId = operatorState.answerMode && operatorState.active && operatorState.active.id;
  _opSetAnswerMode(null);
  _opSetStatus('Pending task cancelled.', 'ok');
  if (!opId) return;
  try {
    await fetch(`${BACKEND}/operations/${encodeURIComponent(opId)}/dismiss`,
                { method: 'POST' });
    _opSetStatusDot('cancelled');   // v6.8: cancelled is not failed
    _railThreadsFill();          // history stops showing "needs attention"
  } catch (_e) { /* backend hiccup — answer mode is already disarmed */ }
}

/* v6.7: persistent pending-task strip — collected state + explicit
   cancel / new-task affordances, pinned above the composer. */
function _opRenderPendingStrip(mode) {
  const strip = document.getElementById('operator-pending-strip');
  const text = document.getElementById('operator-pending-strip-text');
  const decision = document.getElementById('operator-pending-decision');
  if (!strip || !text) return;
  operatorState.pendingDecisionText = null;
  if (decision) decision.classList.add('hidden');
  if (!mode) {
    strip.classList.add('hidden');
    return;
  }
  text.textContent = (mode.summary || mode.question || '').replace(/\s+/g, ' ').trim();
  strip.classList.remove('hidden');
}

function _opSetStatusDot(kind) {
  if (!OPERATOR.statusDot) return;
  OPERATOR.statusDot.classList.remove('is-running', 'is-completed', 'is-failed',
    'is-partial', 'is-awaiting_input', 'is-cancelled', 'is-unknown');
  OPERATOR.statusDot.classList.add('is-' + kind);
  if (OPERATOR.statusLabel) {
    OPERATOR.statusLabel.textContent =
      kind === 'running'   ? 'Running…' :
      kind === 'completed' ? 'Completed' :
      kind === 'partial'   ? 'Completed with issues' :
      kind === 'awaiting_input' ? 'Waiting for your answer' :
      // v6.8: cancelled is a CHOICE, not a failure — its own state.
      kind === 'cancelled' ? 'Cancelled' :
      kind === 'failed'    ? 'Failed' :
      // v7.7: the run's state is not known and its folder could not be read.
      kind === 'unknown'   ? 'Could not load run' :
      'Idle';
    // Provenance comes from the backend execution record, never model prose.
    const rec = operatorState.finalRecord;
    if (rec && rec.planner_provider && ['completed', 'partial', 'failed'].includes(kind)) {
      const provider = rec.planner_provider === 'openai' ? 'OpenAI'
        : rec.planner_provider === 'anthropic' ? 'Anthropic' : 'Unknown';
      const model = typeof rec.planner_model === 'string' ? rec.planner_model : '';
      OPERATOR.statusLabel.textContent += ' · ' + provider + (model ? ' (' + model + ')' : '');
    }
  }
}

function _opStartElapsed() {
  operatorState.elapsedStart = Date.now();
  if (OPERATOR.elapsed) OPERATOR.elapsed.textContent = '0:00';
  operatorState.elapsedTimer = setInterval(() => {
    const s = Math.floor((Date.now() - operatorState.elapsedStart) / 1000);
    if (OPERATOR.elapsed) {
      OPERATOR.elapsed.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    }
  }, 1000);
}

function _opStopElapsed() {
  if (operatorState.elapsedTimer) clearInterval(operatorState.elapsedTimer);
  operatorState.elapsedTimer = null;
}

function _opClearLive() {
  // Remove the current turn's command echo so the next run starts clean.
  if (OPERATOR.active) {
    const echo = OPERATOR.active.querySelector('.operator-command-echo');
    if (echo) echo.remove();
  }
  // Loose live blocks (question messages + answer echoes) go with the turn.
  if (OPERATOR.live) {
    OPERATOR.live
      .querySelectorAll(':scope > .operator-question, :scope > .operator-command-echo')
      .forEach((n) => n.remove());
  }
  if (OPERATOR.timeline) OPERATOR.timeline.innerHTML = '';
  if (OPERATOR.artifactsList) OPERATOR.artifactsList.innerHTML = '';
  { const files = document.getElementById('operator-files'); if (files) files.classList.add('hidden'); }
  { const acts = document.querySelector('#operator-receipt .operator-receipt-actions'); if (acts) acts.remove(); }
  if (OPERATOR.errors) { OPERATOR.errors.innerHTML = ''; OPERATOR.errors.classList.add('hidden'); }
  if (OPERATOR.artifactsCard) OPERATOR.artifactsCard.classList.add('hidden');
  if (OPERATOR.audioPlayer) OPERATOR.audioPlayer.classList.add('hidden');
  if (OPERATOR.audio) { OPERATOR.audio.pause(); OPERATOR.audio.removeAttribute('src'); }
  if (OPERATOR.folder) OPERATOR.folder.textContent = '';
  if (OPERATOR.proposalsPanel) OPERATOR.proposalsPanel.classList.add('hidden');
  if (OPERATOR.proposalsList) OPERATOR.proposalsList.innerHTML = '';
  if (OPERATOR.proposalsStatus) { OPERATOR.proposalsStatus.textContent = ''; OPERATOR.proposalsStatus.className = 'operator-actions-status'; }
  // v1.7: receipt + question furniture + spoken reply + rendered-error dedupe set
  const receiptEl = document.getElementById('operator-receipt');
  if (receiptEl) receiptEl.classList.add('hidden');
  const receiptText = document.getElementById('operator-receipt-text');
  if (receiptText) receiptText.textContent = '';
  _opHideOptionsRow();
  _opStopSpeaking();
  _opRenderedErrors.clear();
  _opSetStatus('');
  operatorState.artifacts = [];
  operatorState.finalRecord = null;
  operatorState.drive = null;
  operatorState.proposals = [];
  operatorState.receipt = '';
}

// Full reset: clear the whole conversation thread (past turns) AND the live
// area. Used when loading a different run from history or starting fresh.
function _opResetUI() {
  if (OPERATOR.thread) OPERATOR.thread.innerHTML = '';
  _opClearLive();
}

// Freeze the finished/aborted current turn into a static block in the thread so
// a new run appends below it instead of wiping it. Cloned nodes lose their
// listeners and ids, so past-turn action buttons are disabled — act on a prior
// run by reopening it from the sidebar history (which reloads it live).
function _opArchiveCurrentTurn() {
  if (!OPERATOR.thread || !OPERATOR.live) return;
  const hasRun = (operatorState.active && operatorState.active.command)
    || operatorState.finalRecord
    || (OPERATOR.timeline && OPERATOR.timeline.children.length);
  if (!hasRun) return;
  // Loose live blocks (question messages + answer echoes appended during a
  // paused run) belong to the turn's record — archive them in DOM order.
  const loose = OPERATOR.live
    ? OPERATOR.live.querySelectorAll(':scope > .operator-question, :scope > .operator-command-echo')
    : [];
  const blocks = [
    OPERATOR.active,
    ...loose,
    OPERATOR.artifactsCard,
  ];
  const turn = document.createElement('div');
  turn.className = 'operator-turn';
  let any = false;
  for (const el of blocks) {
    if (!el || el.classList.contains('hidden')) continue;
    const clone = el.cloneNode(true);
    clone.removeAttribute('id');
    clone.classList.add('is-frozen');
    clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    clone.querySelectorAll('button, input, textarea, audio').forEach((b) => {
      try { b.disabled = true; } catch (_) {}
      b.classList.add('is-frozen');
    });
    // v7.8: a status line ("Recording…", "Transcribing…") is live state,
    // never part of a finished turn.
    clone.querySelectorAll('.operator-actions-status').forEach((n) => { n.textContent = ''; });
    turn.appendChild(clone);
    any = true;
  }
  if (any) OPERATOR.thread.appendChild(turn);
}

// Keep newest content in view as events stream (chat behavior).
function _opScrollToBottom() {
  const s = OPERATOR.scroll;
  if (s) s.scrollTop = s.scrollHeight;
}

const STEP_LABELS = {
  interpret: 'Interpreting command',
  research:  'Researching the live web',
  script:    'Writing audiobook script',
  audio:     'Synthesizing audio',
};

function _opRenderStep(step) {
  if (!OPERATOR.timeline) return;
  let li = OPERATOR.timeline.querySelector(`[data-step="${step.name}"]`);
  if (!li) {
    li = document.createElement('li');
    li.className = 'operator-step';
    li.setAttribute('data-step', step.name);
    li.innerHTML = `
      <span class="operator-step-icon"></span>
      <span class="operator-step-body">
        <span class="operator-step-name"></span>
        <span class="operator-step-detail"></span>
        <span class="operator-step-actions"></span>
      </span>
      <span class="operator-step-time"></span>
    `;
    OPERATOR.timeline.appendChild(li);
    // v7.8: outputs that arrived before their step row.
    (operatorState.artifacts || []).forEach((a) => _opAttachStepAction(a));
  }
  li.classList.remove('is-running', 'is-completed', 'is-failed', 'is-skipped');
  li.classList.add('is-' + step.status);
  li.querySelector('.operator-step-name').textContent = STEP_LABELS[step.name] || step.name;
  li.querySelector('.operator-step-detail').textContent = step.detail || '';
  const icon = li.querySelector('.operator-step-icon');
  icon.textContent =
    step.status === 'completed' ? '✓' :
    step.status === 'failed'    ? '!' :
    step.status === 'skipped'   ? '–' :
    '•';
  const time = li.querySelector('.operator-step-time');
  if (step.started_at && step.completed_at) {
    const dt = (new Date(step.completed_at).getTime() - new Date(step.started_at).getTime()) / 1000;
    time.textContent = `${dt.toFixed(0)}s`;
  } else {
    time.textContent = '';
  }
}

// External artifact kinds: live things in Google's apps, not local files.
// Each renders an anchor that opens in the default browser.
const OPERATOR_EXTERNAL_KINDS = {
  gmail_draft:  { label: 'Open in Gmail',  meta: 'Gmail draft (sits in Drafts until you send)' },
  drive_folder: { label: 'Open in Drive',  meta: 'Google Drive folder (auto-filed by Ridian)' },
  spreadsheet:  { label: 'Open in Sheets', meta: 'Live Google Sheet (in your Drive)' },
  slides:       { label: 'Open in Slides', meta: 'Live Google Slides deck (in your Drive)' },
  browser:      { label: 'Open again',     meta: 'Opened in your browser' },
  quickbooks_invoice: { label: 'Open in QuickBooks',
                        meta: 'UNSENT invoice — review and send in QuickBooks' },
};

// v7.8: what the Files list holds — documents, spreadsheets and PDFs. Every
// other output (a Gmail draft, an invoice, a deck, a Drive folder, audio)
// has its action on the step that produced it, not in a list.
const _OP_FILE_KINDS = new Set(['docx', 'markdown', 'text', 'pdf', 'spreadsheet', 'csv', 'xlsx']);
// Older runs' artifacts carry no step: the step each external kind comes from.
const _OP_KIND_STEP = {
  gmail_draft: 'gmail_draft', quickbooks_invoice: 'quickbooks_invoice', spreadsheet: 'spreadsheet',
  slides: 'deck', browser: 'browser', drive_folder: 'drive_upload',
};

function _opIsFile(art) {
  return !!art && art.name !== 'operation_log.json' && _OP_FILE_KINDS.has(art.kind);
}

// One action element for an output: a link for a live thing elsewhere
// (Gmail, QuickBooks, Sheets…), an Open button for a local file.
function _opArtifactAction(art, className) {
  const extKind = OPERATOR_EXTERNAL_KINDS[art.kind];
  if (extKind && art.path && art.path.startsWith('http')) {
    // Electron routes target=_blank http(s) links to the default browser.
    const a = document.createElement('a');
    a.className = className;
    a.textContent = extKind.label;
    a.href = art.path;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.setAttribute('data-artifact-name', art.name);
    return a;
  }
  if (extKind) return null;             // an external output with no link
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  b.textContent = 'Open';
  b.setAttribute('data-artifact-name', art.name);
  b.addEventListener('click', () => _opOpenArtifactFile(art.name));
  return b;
}

// v7.8: put an output's action on the step that produced it. The step row
// may not exist yet (the artifact can arrive first); _opRenderStep attaches
// whatever is waiting for it.
function _opAttachStepAction(art) {
  if (!OPERATOR.timeline || !art || art.name === 'operation_log.json' || art.kind === 'audio') return;
  const stepName = art.step || _OP_KIND_STEP[art.kind] || '';
  if (!stepName) return;
  const li = OPERATOR.timeline.querySelector(`[data-step="${CSS.escape(stepName)}"]`);
  if (!li) return;
  const row = li.querySelector('.operator-step-actions');
  if (!row || row.querySelector(`[data-artifact-name="${CSS.escape(art.name)}"]`)) return;
  const action = _opArtifactAction(art, 'operator-step-action');
  if (action) row.appendChild(action);
}

// v7.8: "Open in Gmail" also closes the reply — one per draft this run made.
function _opRenderReplyActions() {
  const card = document.getElementById('operator-receipt');
  if (!card) return;
  let row = card.querySelector('.operator-receipt-actions');
  const drafts = (operatorState.artifacts || []).filter((a) => a.kind === 'gmail_draft' && a.path && a.path.startsWith('http'));
  if (!drafts.length) { if (row) row.remove(); return; }
  if (!row) {
    row = document.createElement('div');
    row.className = 'operator-receipt-actions';
    card.appendChild(row);
  }
  row.replaceChildren(...drafts.map((a) => _opArtifactAction(a, 'operator-receipt-action')));
}

// v7.8: the outputs card shows exactly when something in it has content.
function _opSyncOutputsCard() {
  const card = OPERATOR.artifactsCard;
  if (!card) return;
  const shown = (el) => !!el && !el.classList.contains('hidden');
  const status = document.getElementById('operator-actions-status');
  const visible = shown(document.getElementById('operator-files'))
    || shown(document.getElementById('operator-audio-player'))
    || shown(document.getElementById('operator-proposals'))
    || shown(OPERATOR.errors)
    || !!(status && status.textContent.trim());
  card.classList.toggle('hidden', !visible);
}

function _opIconForKind(kind) {
  if (kind === 'audio') return '♪';
  if (kind === 'markdown') return 'M';
  if (kind === 'json') return 'J';
  if (kind === 'gmail_draft') return '✉';
  if (kind === 'drive_folder') return '☁';
  if (kind === 'spreadsheet') return '⊞';
  if (kind === 'slides') return '▤';
  if (kind === 'browser') return '🌐';
  return '·';
}

function _opRenderArtifact(art) {
  if (!OPERATOR.artifactsCard || !art || art.name === 'operation_log.json') return;
  // v7.8: the action on the step that made it (and Gmail at the reply's end).
  _opAttachStepAction(art);
  if (art.kind === 'gmail_draft') _opRenderReplyActions();
  if (art.kind === 'audio' && art.name.toLowerCase().endsWith('.mp3')) _opShowAudio(art.name);
  if (!_opIsFile(art)) return;
  const files = document.getElementById('operator-files');
  if (files) files.classList.remove('hidden');
  // Replace if same name already present (avoid duplicates).
  const existing = OPERATOR.artifactsList.querySelector(`[data-artifact-name="${CSS.escape(art.name)}"]`);
  if (existing) existing.remove();

  const li = document.createElement('li');
  li.className = 'operator-artifact-item';
  li.setAttribute('data-artifact-name', art.name);
  // External-artifact meta lines (don't show the raw kind token).
  const extKind = OPERATOR_EXTERNAL_KINDS[art.kind];
  const metaLine = extKind ? extKind.meta : art.kind;
  li.innerHTML = `
    <span class="operator-artifact-icon" aria-hidden="true">${escapeHtml(_opIconForKind(art.kind))}</span>
    <span>
      <span class="operator-artifact-name">${escapeHtml(art.name)}</span>
      <span class="operator-artifact-meta">${escapeHtml(metaLine)}</span>
    </span>
  `;

  const open = _opArtifactAction(art, 'operator-artifact-open');
  if (open) li.appendChild(open);
  OPERATOR.artifactsList.appendChild(li);
}

function _opShowAudio(filename) {
  if (!OPERATOR.audio || !operatorState.active || !operatorState.active.artifact_folder) return;
  const url = `${BACKEND}/operations/audio?artifact_folder=${encodeURIComponent(operatorState.active.artifact_folder)}&filename=${encodeURIComponent(filename)}`;
  OPERATOR.audio.src = url;
  if (OPERATOR.audioName) OPERATOR.audioName.textContent = filename;
  if (OPERATOR.audioPlayer) OPERATOR.audioPlayer.classList.remove('hidden');
}

// v1.7: identical repeated errors render once (with a ×N counter) instead of
// six red rows — the wall-of-red from repeated Gmail 403s taught us that.
const _opRenderedErrors = new Map();  // message → <li>

// v4.9 point-of-failure fixes: a failure whose remedy we KNOW offers it
// inline, right in the error row — the persistent "Drive offline" badge is
// gone, so the fix must live where the failure surfaces.
const _OP_ERROR_FIXES = [
  { re: /google drive is(n't| not) connected|google_credentials\.json|drive is(n't| not) connected|reconnect google/i,
    label: 'Connect Google Drive',
    run: (report) => _driveInlineConnect(report) },
  { re: /quickbooks is not connected|client id\/secret are not set|connected to the (sandbox|production) environment/i,
    label: 'Open Settings',
    run: () => openSettings() },
  { re: /anthropic_api_key is not set|openai_api_key is not set|api key is invalid|rejected the (api )?key/i,
    label: 'Open Settings',
    run: () => openSettings() },
];

// Two-phase Google connect (ONE sign-in covers Drive AND Gmail — single
// token, multiple scopes). Reports into whatever line the caller owns;
// onDone fires when the flow ends with a connection.
async function _googleTwoPhaseConnect(report, onDone) {
  report('Opening your browser for Google sign-in…');
  try {
    const res = await fetch(`${BACKEND}/google/connect`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = data && data.detail ? data.detail : `HTTP ${res.status}`;
      throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    }
    if (!data.auth_url) throw new Error('Backend did not return a sign-in URL.');
    window.open(data.auth_url);
    report('Complete the Google sign-in in your browser…');
    let waited = 0;
    const timer = setInterval(async () => {
      waited += 2;
      try {
        const s = await fetch(`${BACKEND}/google/status`).then((r) => (r.ok ? r.json() : null));
        if (!s) return;
        if (s.in_progress) {
          if (waited >= 310) { clearInterval(timer); report('Google connect timed out — try again.'); }
          return;
        }
        clearInterval(timer);
        if (s.connected) {
          report(`Google connected as ${s.email || 'your account'}.`);
          if (onDone) onDone(s);
          return;
        }
        if (s.flow_error) { report(`Google connect failed: ${s.flow_error}`); return; }
        report('Google connect did not complete — try again.');
      } catch (_) { /* transient */ }
    }, 2000);
  } catch (err) {
    report(`Google connect failed: ${err && err.message ? err.message : err}`);
  }
}

// Inline point-of-failure variant (error rows in the chat).
async function _driveInlineConnect(report) {
  return _googleTwoPhaseConnect(
    (t) => report(t),
    () => report('Google Drive connected — run the action again.'));
}

function _opRenderError(message) {
  if (!OPERATOR.errors) return;
  OPERATOR.errors.classList.remove('hidden');
  if (!OPERATOR.errors.querySelector('.operator-errors-title')) {
    OPERATOR.errors.innerHTML = `
      <div class="operator-errors-title">Issues during this operation</div>
      <ul class="operator-errors-list"></ul>
    `;
    _opRenderedErrors.clear();
  }
  const existing = _opRenderedErrors.get(message);
  if (existing) {
    const n = (parseInt(existing.dataset.count || '1', 10) || 1) + 1;
    existing.dataset.count = String(n);
    let c = existing.querySelector('.op-err-count');
    if (!c) {
      c = document.createElement('span');
      c.className = 'op-err-count';
      existing.appendChild(c);
    }
    c.textContent = `  (×${n})`;
    return;
  }
  const ul = OPERATOR.errors.querySelector('.operator-errors-list');
  const li = document.createElement('li');
  const msg = document.createElement('span');
  msg.textContent = message;
  li.appendChild(msg);
  li.dataset.count = '1';
  const fix = _OP_ERROR_FIXES.find((f) => f.re.test(message));
  if (fix) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-ghost btn-compact operator-error-fix';
    b.textContent = fix.label;
    b.addEventListener('click', () => fix.run((t) => { msg.textContent = t; }));
    li.appendChild(b);
  }
  ul.appendChild(li);
  _opRenderedErrors.set(message, li);
}

/* ----- v1.7: receipt + open questions + voice ----- */

function _opRenderReceipt(text) {
  const card = document.getElementById('operator-receipt');
  const body = document.getElementById('operator-receipt-text');
  if (!card || !body) return;
  // v7.4: sanitized Markdown — headings, paragraphs, lists and bold, built
  // from DOM nodes only (markdown.js); raw HTML stays literal text.
  if (window.RidianMarkdown) window.RidianMarkdown.renderInto(body, text);
  else body.textContent = text;
  card.classList.remove('hidden');
  _opRenderReplyActions();
}

// The question renders as a normal Ridian message in the thread — no separate
// banner. Answering happens in the composer itself (placeholder + answer
// chip, armed by the caller) plus, for structured questions, the tappable
// options row riding the composer. interactive=false when replaying from
// history (session is gone): the question stays in the record, but no
// options row is shown and answer mode is never armed.
function _opRenderNeedsInput(need, interactive = true) {
  const host = OPERATOR.live || OPERATOR.active;
  if (!host) return;
  // Dedupe by id on rehydrate + live double-fires. v7.8: the same pending
  // item asked again arrives with the SAME id and its latest wording — the
  // one card is updated in place, never a second card.
  const existing = need.id ? host.querySelector(`[data-need-id="${need.id}"]`) : null;
  if (existing) {
    const q = existing.querySelector('.operator-question-q');
    if (q) q.textContent = need.question || '';
    let hint = existing.querySelector('.operator-question-hint');
    if (need.context_hint) {
      if (!hint) {
        hint = document.createElement('span');
        hint.className = 'operator-question-hint';
        existing.appendChild(hint);
      }
      hint.textContent = need.context_hint;
    } else if (hint) {
      hint.remove();
    }
    if (interactive) _opRenderOptionsRow(need);
    return;
  }
  const block = document.createElement('div');
  block.className = 'operator-question';
  if (need.id) block.setAttribute('data-need-id', need.id);

  const label = document.createElement('span');
  label.className = 'operator-question-label';
  label.textContent = 'Ridian needs an answer';
  block.appendChild(label);

  const q = document.createElement('div');
  q.className = 'operator-question-q';
  q.textContent = need.question || '';
  block.appendChild(q);

  if (need.context_hint) {
    const hint = document.createElement('span');
    hint.className = 'operator-question-hint';
    hint.textContent = need.context_hint;
    block.appendChild(hint);
  }

  host.appendChild(block);
  if (interactive) _opRenderOptionsRow(need);
}

// v7.6: a parked run that could not continue (the app restarted without its
// saved state, or closed while it was continuing). Never a bare error: say
// so, and offer the original command again as a NEW run.
function _opRenderExpired(data) {
  const host = OPERATOR.live || OPERATOR.active;
  if (!host || host.querySelector('.operator-expired')) return;
  const info = data || {};
  const block = document.createElement('div');
  block.className = 'operator-question operator-expired';
  const label = document.createElement('span');
  label.className = 'operator-question-label';
  label.textContent = info.expired === false ? 'This run has ended' : 'This run expired';
  block.appendChild(label);
  const q = document.createElement('div');
  q.className = 'operator-question-q';
  q.textContent = info.message || 'This run expired and cannot continue. Send the command again if it is still needed.';
  block.appendChild(q);
  const command = String(info.command || '').trim();
  if (command) {
    const again = document.createElement('button');
    again.type = 'button';
    again.className = 'btn btn-compact operator-send-again-btn';
    again.textContent = 'Send again';
    again.addEventListener('click', () => _opSendAgain(command));
    block.appendChild(again);
  }
  host.appendChild(block);
  _opScrollToBottom();
}

function _opSendAgain(command) {
  if (operatorState.running || !OPERATOR.command) return;
  _opSetAnswerMode(null);
  OPERATOR.command.value = command;
  _opSubmit();
}

// Structured question → tappable choice buttons (the tool declared them),
// rendered in the composer zone like suggested replies. Hidden whenever
// answer mode disarms (dispatch, ✕ on the chip, navigation).
function _opRenderOptionsRow(need) {
  const row = document.getElementById('operator-options-row');
  if (!row) return;
  const options = Array.isArray(need.options) ? need.options : [];
  row.innerHTML = '';
  if (!options.length) {
    row.classList.add('hidden');
    return;
  }
  options.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-compact operator-choice-btn';
    b.textContent = opt.label || opt.value || 'Option';
    const action = opt.action || 'submit';
    if (action === 'disabled') {
      b.disabled = true;
      b.classList.add('is-disabled');
    } else if (action === 'compose') {
      b.classList.add('btn-ghost');
      b.addEventListener('click', () => {
        if (OPERATOR.command) {
          // v6.7: compose buttons may PREFILL the composer (the catalog
          // item token — the ONE sanctioned prefill; the id rides the
          // token, never display text). Click fills; the operator still
          // types the rest (e.g. the quantity) and submits.
          if (opt.prefill) {
            OPERATOR.command.value = opt.prefill;
            _opUpdateSendEnabled();
          }
          if (opt.placeholder) OPERATOR.command.setAttribute('placeholder', opt.placeholder);
          OPERATOR.command.focus();
          const end = OPERATOR.command.value.length;
          OPERATOR.command.setSelectionRange(end, end);
        }
      });
    } else if (action === 'upload') {
      b.classList.add('btn-ghost');
      b.addEventListener('click', () => _opAttachPdfClick());  // → uploads to this awaiting op
    } else { // submit → resume the SAME operation with this choice
      b.classList.add('btn-primary');
      b.addEventListener('click', () => {
        if (operatorState.active && operatorState.active.id) {
          _opContinue(operatorState.active.id, opt.value || opt.label || '');
        }
      });
    }
    row.appendChild(b);
  });
  row.classList.remove('hidden');
}

function _opHideOptionsRow() {
  const row = document.getElementById('operator-options-row');
  if (row) {
    row.classList.add('hidden');
    row.innerHTML = '';
  }
}

/* v3.8: two-writer voice state. A PERSISTENT master (localStorage; the
   Settings checkbox is its ONLY writer — the "in a meeting" switch) and a
   SESSION mute (in-memory; the receipt speaker is its ONLY writer, and it
   RESETS on a new chat / new run). Effective voice = master ON and not
   session-muted. The old design conflated both into one persisted flag, so
   a single speaker tap left every future session mysteriously silent. */
const VOICE_MASTER_KEY = 'ridian.voiceMaster';
// Legacy pre-v3.8 key: written by SPEAKER taps under the old one-flag
// design, so a stored 'false' is a stale mute — NOT a deliberate master-off
// choice (that semantic didn't exist yet). Reading it as the master left
// the app defaulting to muted with a dead button. Migration: ignore its
// value entirely and delete it; the master defaults ON under its own key,
// written only by the new writers below.
const VOICE_REPLIES_KEY = 'ridian.voiceReplies';
try {
  if (window.localStorage.getItem(VOICE_REPLIES_KEY) !== null) {
    window.localStorage.removeItem(VOICE_REPLIES_KEY);
  }
} catch (_) { /* storage unavailable — defaults still apply */ }

let _voiceSessionMuted = false;   // never persisted, by design

function _opVoiceMasterOn() {
  try { return window.localStorage.getItem(VOICE_MASTER_KEY) !== 'false'; }
  catch (_) { return true; }
}

function _opVoiceEnabled() {
  return _opVoiceMasterOn() && !_voiceSessionMuted;
}

// Writers of the persistent master: the Settings checkbox (on/off), and the
// receipt speaker in ONE direction only — a tap on a dead-muted speaker
// turns the master back ON (an explicit tap IS explicit intent; the speaker
// never turns the master OFF).
function _opSetVoiceMaster(on) {
  try { window.localStorage.setItem(VOICE_MASTER_KEY, on ? 'true' : 'false'); } catch (_) {}
  const chk = document.getElementById('settings-voice-replies');
  if (chk) chk.checked = !!on;
  if (!on) _opStopSpeaking();
  _opSyncSpeakerIcon();
}

// Receipt speaker — the ONLY writer of the session mute.
function _opSetSessionMuted(muted) {
  _voiceSessionMuted = !!muted;
  if (muted) _opStopSpeaking();   // muting stops the current read instantly
  _opSyncSpeakerIcon();
}

// Fresh start (new chat / new run): voice returns by default.
function _opResetSessionMute() {
  _voiceSessionMuted = false;
  _opSyncSpeakerIcon();
}

// The receipt speaker reflects the EFFECTIVE state — dimmed when the session
// is muted OR the Settings master is off (its tooltip says which).
function _opSyncSpeakerIcon() {
  const btn = document.getElementById('operator-receipt-speak');
  if (!btn) return;
  const masterOff = !_opVoiceMasterOn();
  const muted = masterOff || _voiceSessionMuted;
  btn.classList.toggle('is-muted', muted);
  btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  const label = masterOff
    ? 'Voice off (Settings master) — click to turn back on'
    : (muted ? 'Voice muted for this chat — click to unmute'
             : 'Mute voice for this chat');
  btn.title = label;
  btn.setAttribute('aria-label', label);
}

/* v3.7: read-aloud via OpenAI TTS. The renderer posts capped text to the
   backend (/tts/speak — the OpenAI key never leaves the server; voice +
   model are read from Settings there on EVERY call, so a voice change
   applies to the next reply with no restart). Any failure falls back to
   the browser's speechSynthesis; _opSpeak is fire-and-forget after the
   text renders, so a dead voice call can never affect the text display. */
const _TTS_SPOKEN_CHARS = 600;   // renderer trim; backend hard-caps at 1200

let _ttsAudio = null;   // the playing Audio element (null when idle)
let _ttsToken = 0;      // bumped on stop/mute; stale fetches self-discard

function _opStopSpeaking() {
  _ttsToken += 1;   // invalidate any in-flight TTS fetch
  if (_ttsAudio) {
    try { _ttsAudio.pause(); } catch (_) {}
    try { if (_ttsAudio.src) URL.revokeObjectURL(_ttsAudio.src); } catch (_) {}
    _ttsAudio = null;
  }
  try { window.speechSynthesis.cancel(); } catch (_) {}   // fallback path too
}

// First _TTS_SPOKEN_CHARS chars, backed off to the last sentence end so the
// voice never stops mid-word. Receipts front-load the summary; the tail is
// file paths and reconciliation lines that read terribly aloud anyway.
function _ttsTrim(text) {
  if (text.length <= _TTS_SPOKEN_CHARS) return text;
  const head = text.slice(0, _TTS_SPOKEN_CHARS);
  const m = head.match(/[\s\S]*[.!?](?=\s|$)/);
  return (m ? m[0] : head).trim();
}

// The pre-v3.7 reader, kept verbatim as the fallback engine.
function _opSpeakBrowser(clean) {
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean.slice(0, 1200));
    _applyBestVoice(utter);
    utter.rate = 1.05;
    window.speechSynthesis.speak(utter);
  } catch (_) { /* speechSynthesis unavailable — silently skip */ }
}

function _opSpeak(text) {
  if (!text || !_opVoiceEnabled()) return;
  // Strip markdown-ish noise so the voice doesn't read asterisks.
  const clean = text.replace(/[*_#`>]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
  if (!clean) return;
  _opStopSpeaking();
  const spoken = _ttsTrim(clean);
  const token = _ttsToken;   // captured AFTER the stop's bump
  (async () => {
    try {
      const res = await fetch(`${BACKEND}/tts/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: spoken }),
      });
      if (!res.ok) {
        // Carry the backend's named reason (missing key / 401 / 429 / …)
        // into the failure path instead of a bare status code.
        const d = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}${d && d.detail ? ` — ${d.detail}` : ''}`);
      }
      const blob = await res.blob();
      // Muted or superseded while the audio was generating? Drop it.
      if (token !== _ttsToken || !_opVoiceEnabled()) return;
      const audio = new Audio(URL.createObjectURL(blob));
      _ttsAudio = audio;
      audio.addEventListener('ended', () => {
        try { URL.revokeObjectURL(audio.src); } catch (_) {}
        if (_ttsAudio === audio) _ttsAudio = null;
      });
      await audio.play();
    } catch (err) {
      // OpenAI TTS unavailable or playback refused — degrade to the browser
      // voice quietly on screen, but never silently in the record: the named
      // reason (backend detail, or the DOM error name for playback failures
      // — NotSupportedError = blocked source, NotAllowedError = autoplay)
      // goes to backend.log via /tts/report for forensics.
      const reason = err && err.message
        ? `${err.name && err.name !== 'Error' ? err.name + ': ' : ''}${err.message}`
        : String(err);
      try {
        fetch(`${BACKEND}/tts/report`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        }).catch(() => {});
      } catch (_) { /* reporting must never break the fallback */ }
      if (token === _ttsToken && _opVoiceEnabled()) _opSpeakBrowser(spoken);
    }
  })();
}

/* ----- v1.7: voice input (MediaRecorder → Whisper) ----- */

const _micState = { recorder: null, chunks: [], timer: null, starting: false, discard: false, runSeq: 0 };
// v7.8: bumped whenever a run starts (a new command, an answer, Start task).
// A dictation belongs to the composer it began in: one still recording or
// transcribing when a run starts is dropped, never pasted in afterwards.
var _opRunSeq = 0;
const _MIC_RECORDING = 'Recording…';

function _opMicActive() {
  return !!(_micState.recorder && _micState.recorder.state === 'recording');
}

// v7.8: the indicator says Recording… only while a recorder really is.
function _opMicSync() {
  const btn = document.getElementById('operator-mic-btn');
  const active = _opMicActive();
  if (btn) btn.classList.toggle('is-recording', active);
  if (!active && OPERATOR.status && OPERATOR.status.textContent.startsWith(_MIC_RECORDING)) _opSetStatus('');
}

// v7.8: a run is starting — it owns the composer now.
function _opRunStarting() {
  _opRunSeq += 1;
  if (_opMicActive()) {
    _micState.discard = true;
    _micState.recorder.stop();
  }
  _opMicSync();
}

async function _opMicToggle() {
  if (sovereignUI?.active) return;
  const btn = document.getElementById('operator-mic-btn');
  if (!btn) return;
  if (_opMicActive()) {
    _micState.recorder.stop();
    return;
  }
  // v7.8: a second press while the microphone is still opening must not
  // start a second recorder (the first would record, orphaned, for 60 s).
  if (_micState.starting || _micState.recorder) return;
  _micState.starting = true;
  // v3.8 barge-in: reaching for the mic yields the floor — stop the current
  // read before recording starts. Not a mute; the next reply speaks.
  _opStopSpeaking();
  let stream;
  let recorder;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
  } catch (err) {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    _opSetStatus('Microphone unavailable — check Windows mic permissions for Ridian.', 'err');
    return;
  } finally {
    _micState.starting = false;
  }
  _micState.chunks = [];
  _micState.discard = false;
  _micState.runSeq = _opRunSeq;
  _micState.recorder = recorder;
  recorder.ondataavailable = (e) => { if (e.data && e.data.size) _micState.chunks.push(e.data); };
  recorder.onstop = async () => {
    clearTimeout(_micState.timer);
    btn.classList.remove('is-recording');
    stream.getTracks().forEach((t) => t.stop());
    const stale = () => _micState.discard || _micState.runSeq !== _opRunSeq;
    if (stale()) {
      // A run started while recording: the dictation is dropped and the
      // indicator clears (nothing lands in the composer after the start).
      _micState.recorder = null;
      _micState.chunks = [];
      _opMicSync();
      return;
    }
    btn.classList.add('is-transcribing');
    _opSetStatus('Transcribing…');
    try {
      const blob = new Blob(_micState.chunks, { type: 'audio/webm' });
      const b64 = await new Promise((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result).split(',')[1] || '');
        r.onerror = reject;
        r.readAsDataURL(blob);
      });
      const res = await fetch(`${BACKEND}/operations/transcribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio_base64: b64, mime: 'audio/webm' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
      const text = (data.text || '').trim();
      if (stale()) {
        _opSetStatus('');     // a run started while transcribing: dropped
      } else if (text && OPERATOR.command) {
        OPERATOR.command.value = OPERATOR.command.value
          ? OPERATOR.command.value.trimEnd() + ' ' + text
          : text;
        OPERATOR.command.focus();
        _opUpdateSendEnabled();
        _opSetStatus('Heard you. Review and send.', 'ok');
      } else {
        _opSetStatus("Didn't catch that — try again closer to the mic.", 'err');
      }
    } catch (err) {
      _opSetStatus(`Voice input failed: ${err && err.message ? err.message : err}`, 'err');
    } finally {
      btn.classList.remove('is-transcribing');
      _micState.recorder = null;
      _micState.chunks = [];
    }
  };
  recorder.start();
  btn.classList.add('is-recording');
  _opSetStatus(`${_MIC_RECORDING} click the mic again to stop.`);
  // Hard cap: auto-stop at 60 seconds.
  _micState.timer = setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
  }, 60000);
}

function _opProposalSummary(prop) {
  const k = prop.kind;
  const p = prop.payload || {};
  if (k === 'fact')      return p.fact || '(empty fact)';
  if (k === 'contact')   return [p.name, p.role, p.company].filter(Boolean).join(' · ') || '(empty contact)';
  if (k === 'follow_up') return [p.what, p.due_iso && `due ${p.due_iso}`, p.who && `for ${p.who}`].filter(Boolean).join(' · ') || '(empty follow-up)';
  if (k === 'decision')  return p.decision || '(empty decision)';
  return JSON.stringify(p).slice(0, 200);
}

function _opRenderMemoryProposal(prop) {
  if (!OPERATOR.proposalsPanel || !OPERATOR.proposalsList) return;
  OPERATOR.proposalsPanel.classList.remove('hidden');

  let li = OPERATOR.proposalsList.querySelector(`[data-proposal-id="${prop.id}"]`);
  if (!li) {
    li = document.createElement('li');
    li.className = 'operator-proposal-item';
    li.setAttribute('data-proposal-id', prop.id);
    li.innerHTML = `
      <span class="operator-proposal-kind"></span>
      <span class="operator-proposal-body">
        <span class="operator-proposal-summary"></span>
        <span class="operator-proposal-reason"></span>
      </span>
      <span class="operator-proposal-actions">
        <button type="button" class="operator-proposal-btn is-confirm">Confirm</button>
        <button type="button" class="operator-proposal-btn is-dismiss">Dismiss</button>
      </span>
    `;
    li.querySelector('.operator-proposal-actions .is-confirm')
      .addEventListener('click', () => _opCommitProposals({ confirmed: [prop.id] }));
    li.querySelector('.operator-proposal-actions .is-dismiss')
      .addEventListener('click', () => _opCommitProposals({ dismissed: [prop.id] }));
    OPERATOR.proposalsList.appendChild(li);
  }

  li.querySelector('.operator-proposal-kind').textContent = (prop.kind || '').replace('_', ' ');
  li.querySelector('.operator-proposal-summary').textContent = _opProposalSummary(prop);
  const reasonEl = li.querySelector('.operator-proposal-reason');
  reasonEl.textContent = prop.reason ? `Why: ${prop.reason}` : '';
  _opPaintProposalStatus(li, prop.status || 'proposed');
}

function _opPaintProposalStatus(li, status) {
  li.classList.remove('is-committed', 'is-dismissed');
  if (status === 'committed') li.classList.add('is-committed');
  if (status === 'dismissed') li.classList.add('is-dismissed');
  li.querySelectorAll('.operator-proposal-btn').forEach((b) => {
    b.disabled = status === 'committed' || status === 'dismissed';
  });
  if (status === 'committed' || status === 'dismissed') {
    const actions = li.querySelector('.operator-proposal-actions');
    if (actions && !actions.querySelector('.operator-proposal-tag')) {
      const tag = document.createElement('span');
      tag.className = 'operator-proposal-tag';
      tag.style.fontSize = 'var(--fs-xs)';
      tag.style.color = status === 'committed' ? 'var(--color-success)' : 'var(--color-muted-soft)';
      tag.style.fontWeight = '600';
      tag.style.alignSelf = 'center';
      tag.textContent = status === 'committed' ? 'Saved' : 'Dismissed';
      actions.appendChild(tag);
    }
  }
}

function _opSetProposalsStatus(text, kind) {
  if (!OPERATOR.proposalsStatus) return;
  OPERATOR.proposalsStatus.textContent = text || '';
  OPERATOR.proposalsStatus.className = 'operator-actions-status';
  if (kind === 'ok') OPERATOR.proposalsStatus.classList.add('is-ok');
  if (kind === 'err') OPERATOR.proposalsStatus.classList.add('is-err');
}

async function _opCommitProposals({ confirmed = [], dismissed = [] }) {
  if (!operatorState.active || !operatorState.active.id) {
    _opSetProposalsStatus('No active operation id — cannot save proposals.', 'err');
    return;
  }
  if (!confirmed.length && !dismissed.length) return;
  _opSetProposalsStatus('Saving…');
  try {
    const res = await fetch(`${BACKEND}/operations/${encodeURIComponent(operatorState.active.id)}/memory/commit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmed, dismissed }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    (data.written || []).forEach((w) => {
      const li = OPERATOR.proposalsList.querySelector(`[data-proposal-id="${w.id}"]`);
      if (li) _opPaintProposalStatus(li, 'committed');
      const prop = operatorState.proposals.find((p) => p.id === w.id);
      if (prop) prop.status = 'committed';
    });
    (data.dismissed || []).forEach((id) => {
      const li = OPERATOR.proposalsList.querySelector(`[data-proposal-id="${id}"]`);
      if (li) _opPaintProposalStatus(li, 'dismissed');
      const prop = operatorState.proposals.find((p) => p.id === id);
      if (prop) prop.status = 'dismissed';
    });
    const summary = [];
    if ((data.written || []).length) summary.push(`${data.written.length} saved to memory`);
    if ((data.dismissed || []).length) summary.push(`${data.dismissed.length} dismissed`);
    if ((data.skipped || []).length) summary.push(`${data.skipped.length} skipped`);
    _opSetProposalsStatus(summary.join(' · ') || 'Done.', 'ok');
  } catch (err) {
    _opSetProposalsStatus(`Could not save: ${err && err.message ? err.message : err}`, 'err');
  }
}

function _opPendingProposalIds() {
  return operatorState.proposals
    .filter((p) => (p.status || 'proposed') === 'proposed')
    .map((p) => p.id);
}

async function _opParseSSE(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx;
    while ((idx = buffer.indexOf('\n\n')) !== -1) {
      const rawEvent = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const evt = _opParseSSEBlock(rawEvent);
      if (evt) _opHandleEvent(evt);
    }
  }
}

function _opParseSSEBlock(block) {
  let event = 'message';
  const dataLines = [];
  for (const line of block.split(/\r?\n/)) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) dataLines.push(line.slice(5).trimStart());
  }
  if (!dataLines.length) return null;
  let data = null;
  try { data = JSON.parse(dataLines.join('\n')); } catch (_) { data = { raw: dataLines.join('\n') }; }
  return { event, data };
}

function _opHandleEvent(evt) {
  switch (evt.event) {
    case 'start':
      operatorState.active = evt.data || {};
      if (OPERATOR.folder) OPERATOR.folder.textContent = evt.data.artifact_folder || '';
      // v3.6: a run launched with the background toggle is watched for
      // done/parked notifications from its first event.
      if (operatorState.pendingBackground && evt.data && evt.data.id && !evt.data.resumed) {
        _bgRegister(evt.data.id);
        operatorState.pendingBackground = false;
      }
      _opSetStatusDot('running');
      break;
    case 'step':
      _opRenderStep(evt.data || {});
      break;
    case 'artifact': {
      const a = evt.data || {};
      operatorState.artifacts.push(a);
      _opRenderArtifact(a);
      break;
    }
    case 'memory_proposal': {
      const prop = evt.data || {};
      if (prop && prop.id) {
        operatorState.proposals.push(prop);
        _opRenderMemoryProposal(prop);
      }
      break;
    }
    case 'needs_input': {
      const need = evt.data || {};
      if (need && need.question) {
        _opRenderNeedsInput(need);
        _opSetAnswerMode({
          opId: operatorState.active && operatorState.active.id,
          question: need.question,
          buttonsOnly: !!need.buttons_only,
          summary: need.task_summary || '',   // v6.7: the pending strip
        });
      }
      break;
    }
    case 'message': {
      const text = (evt.data && evt.data.text) || '';
      // "Planner → calling tool: X" markers are debug noise; the planner's
      // actual receipt (final message) is the thing worth showing + speaking.
      if (text && !text.startsWith('Planner →')) {
        operatorState.receipt = text;
        _opRenderReceipt(text);
      }
      break;
    }
    case 'error':
      _opRenderError((evt.data && evt.data.message) || 'Unknown error');
      break;
    case 'checkpointed':
      // v7.8: the app is closing; the run stopped after its current step and
      // continues from there when Ridian Operator starts again.
      operatorState.finalRecord = { ...(evt.data || {}), status: 'running' };
      _opSetStatus((evt.data && evt.data.message) || 'Paused until Ridian Operator starts again.', 'ok');
      break;
    case 'expired':
      // v7.6: the answer reached a run that cannot continue.
      _opSetAnswerMode(null);
      operatorState.finalRecord = { ...(evt.data || {}), status: 'failed' };
      _opSetStatusDot('failed');
      _opRenderExpired(evt.data);
      refreshApprovalsBadge();
      _railThreadsFill();
      break;
    case 'complete':
      operatorState.finalRecord = evt.data || null;
      if (!(evt.data && evt.data.awaiting_input)) _opSetAnswerMode(null);
      _opSetStatusDot(((evt.data && evt.data.status) || 'completed'));
      _folderArtifactsRefresh();   // v3.5: a finished run may add artifacts
      // v1.7: speak the receipt aloud if voice replies are on.
      if (operatorState.receipt) _opSpeak(operatorState.receipt);
      break;
    case 'end':
      _opStopElapsed();
      _opSetRunning(false);
      // If we never received a 'complete' event, mark as failed for clarity.
      if (!operatorState.finalRecord) _opSetStatusDot('failed');
      break;
  }
  _opScrollToBottom();
}

async function _opSubmit(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (sovereignUI?.active) return sovereignUI.submit();
  // A run is in flight: don't dispatch, but never swallow silently — the
  // draft stays visible in the composer and the user is told why.
  if (operatorState.running) {
    _opSetStatus('Ridian is still working — wait for it to finish (or press Stop). Your draft stays in the box.', 'err');
    return;
  }
  const command = (OPERATOR.command && OPERATOR.command.value || '').trim();
  if (command.length < 4) {
    _opSetStatus('Type a command first.', 'err');
    return;
  }
  // Answer mode (v2.7 — explicit, chip-visible): the composer sends an ANSWER
  // only while answer mode is armed. Dismissing the chip makes this a new
  // command even though a question is still open.
  if (operatorState.answerMode && operatorState.active && operatorState.active.id) {
    // v6.7: text that reads like a NEW REQUEST while a question is pending
    // is never silently consumed as the answer — the strip asks which the
    // operator meant. Bypassed once they choose "It's my answer".
    if (operatorState.pendingDecisionText !== command && _opLooksLikeNewTask(command)) {
      _opShowPendingDecision(command);
      return;
    }
    operatorState.pendingDecisionText = null;
    return _opContinue(operatorState.active.id, command);
  }
  // Conversation flow: archive the finished turn into the thread instead of
  // wiping it, then start a fresh live turn. Clear the composer so it's always
  // empty and ready at the bottom.
  // v3.8: a genuinely NEW run gets voice back — the session mute is
  // per-conversation, never a lingering global state. (The answer-mode
  // branch above resumes the SAME run and deliberately keeps the mute.)
  _opResetSessionMute();
  _opRunStarting();
  _opArchiveCurrentTurn();
  _opClearLive();
  if (OPERATOR.command) OPERATOR.command.value = '';
  _opSetRunning(true);
  if (OPERATOR.active) OPERATOR.active.classList.remove('hidden');
  _opRenderCommandEcho(command);   // the user's message, at the top of this turn
  _opSetStatusDot('running');
  _opStartElapsed();
  _opScrollToBottom();

  operatorState.abortController = new AbortController();

  try {
    const researchModelEl = document.getElementById('operator-research-model');
    const scriptModelEl = document.getElementById('operator-script-model');
    const effortEl = document.getElementById('operator-effort');
    // v3.6: fire-and-forget flag. The run is ALWAYS detached server-side;
    // this marks it safe-only (save_memory parks) + registers notifications.
    const bgToggle = document.getElementById('operator-background-toggle');
    operatorState.pendingBackground = !!(bgToggle && bgToggle.checked);
    const res = await fetch(`${BACKEND}/operations/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
      body: JSON.stringify({
        command,
        project_id: _activeProjectId || '',
        research_model: (researchModelEl && researchModelEl.value) || '',
        script_model: (scriptModelEl && scriptModelEl.value) || '',
        effort: (effortEl && effortEl.value) || '',
        background: operatorState.pendingBackground,
      }),
      signal: operatorState.abortController.signal,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    await _opParseSSE(res);
  } catch (err) {
    if (err.name === 'AbortError') {
      _opSetStatus('Operation cancelled.', 'err');
    } else {
      const msg = err && err.message ? err.message : String(err);
      _opRenderError(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
        ? 'Backend is not reachable.' : msg);
    }
    _opSetStatusDot('failed');
  } finally {
    _opStopElapsed();
    _opSetRunning(false);
    operatorState.abortController = null;
  }
}

// Append the operator's answer inline in the SAME live turn (not a new turn).
function _opAppendUserMessage(text) {
  const host = OPERATOR.live || OPERATOR.active;
  if (!host) return;
  const echo = document.createElement('div');
  echo.className = 'operator-command-echo';
  const label = document.createElement('span');
  label.className = 'operator-command-echo-label';
  label.textContent = 'You';
  const body = document.createElement('span');
  body.className = 'operator-command-echo-body';
  body.textContent = text;
  echo.appendChild(label);
  echo.appendChild(body);
  host.appendChild(echo);
}

// v2: resume a paused operation. Streams the continued run into the SAME turn
// via POST /operations/{id}/continue — the operation keeps its context/folder.
async function _opContinue(opId, answer) {
  if (operatorState.running) return;
  _opRunStarting();
  if (OPERATOR.command) OPERATOR.command.value = '';
  _opAppendUserMessage(answer);
  // Dispatched: disarming also clears the question furniture (placeholder +
  // options row). Re-armed if Ridian asks again.
  _opSetAnswerMode(null);
  operatorState.finalRecord = null;   // no longer awaiting; reset on next complete
  _opSetRunning(true);
  _opSetStatusDot('running');
  _opStartElapsed();
  _opScrollToBottom();

  operatorState.abortController = new AbortController();
  try {
    const res = await fetch(`${BACKEND}/operations/${encodeURIComponent(opId)}/continue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
      body: JSON.stringify({ answer }),
      signal: operatorState.abortController.signal,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    await _opParseSSE(res);
  } catch (err) {
    if (err.name === 'AbortError') {
      _opSetStatus('Operation cancelled.', 'err');
    } else {
      const msg = err && err.message ? err.message : String(err);
      _opRenderError(/Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
        ? 'Backend is not reachable.' : msg);
    }
    _opSetStatusDot('failed');
  } finally {
    _opStopElapsed();
    _opSetRunning(false);
    operatorState.abortController = null;
  }
}

/* ----- v2.3: PDF / text as a grounding source ----- */

function _opAttachPdfClick() {
  const input = document.getElementById('operator-pdf-input');
  if (input) input.click();
}

async function _opHandlePdfFile(file) {
  if (!file) return;
  // If a run is paused awaiting a grounding answer, the PDF ANSWERS it and
  // resumes that run. Otherwise it's staged as the source for the next command.
  const awaiting = operatorState.answerMode
    && operatorState.active && operatorState.active.id;
  if (awaiting) {
    await _opUploadPdfToOperation(operatorState.active.id, file);
  } else {
    await _opStageSourcePdf(file);
  }
}

// v6.0 Phase 6: PDF, .docx, .txt and .md all intake through one endpoint.
async function _opStageSourcePdf(file) {
  _opSetStatus(`Reading ${file.name}…`);
  try {
    const fd = new FormData();
    fd.append('file', file, file.name);
    const res = await fetch(`${BACKEND}/sources/stage-document`, { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
    _opShowSourceChip(`📎 ${file.name} — ${data.chars} chars${data.truncated ? ' (truncated)' : ''} · Ridian will build only from this`);
    _opSetStatus('Source attached. Type your command and Ridian will build only from it.', 'ok');
  } catch (err) {
    _opSetStatus(`Couldn't attach document: ${err && err.message ? err.message : err}`, 'err');
  }
}

async function _opUploadPdfToOperation(opId, file) {
  if (operatorState.running) return;
  _opAppendUserMessage(`📎 Uploaded ${file.name}`);
  _opHideOptionsRow();   // the upload IS the answer; the question is settled
  operatorState.finalRecord = null;
  _opSetRunning(true);
  _opSetStatusDot('running');
  _opStartElapsed();
  _opScrollToBottom();
  operatorState.abortController = new AbortController();
  try {
    const fd = new FormData();
    fd.append('file', file, file.name);
    const res = await fetch(`${BACKEND}/operations/${encodeURIComponent(opId)}/upload-source`, {
      method: 'POST', body: fd, signal: operatorState.abortController.signal,
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    await _opParseSSE(res);
  } catch (err) {
    if (err.name === 'AbortError') _opSetStatus('Cancelled.', 'err');
    else _opRenderError(err && err.message ? err.message : String(err));
    _opSetStatusDot('failed');
  } finally {
    _opStopElapsed();
    _opSetRunning(false);
    operatorState.abortController = null;
  }
}

// Stage the text currently in the composer as the grounding source. If a run
// is paused awaiting a grounding answer, the text ANSWERS it (resumes); else
// it's staged for the next command (build strictly from it).
async function _opPasteAsSource() {
  const text = (OPERATOR.command && OPERATOR.command.value || '').trim();
  if (text.length < 40) {
    _opSetStatus('Paste the source text into the box first (a few sentences), then choose “+ → Paste text as source”.', 'err');
    if (OPERATOR.command) OPERATOR.command.focus();
    return;
  }
  const awaiting = operatorState.answerMode
    && operatorState.active && operatorState.active.id;
  if (awaiting) {
    return _opContinue(operatorState.active.id, text);   // answer the paused question
  }
  _opSetStatus('Attaching pasted text as source…');
  try {
    const res = await fetch(`${BACKEND}/sources/stage-text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
    if (OPERATOR.command) OPERATOR.command.value = '';
    _opUpdateSendEnabled();
    _opShowSourceChip(`📋 Pasted text — ${data.chars} chars · Ridian will build only from this`);
    _opSetStatus('Source attached. Type your command and Ridian will build only from it.', 'ok');
  } catch (err) {
    _opSetStatus(`Couldn't attach text: ${err && err.message ? err.message : err}`, 'err');
  }
}

function _opShowSourceChip(text) {
  const chip = document.getElementById('operator-source-chip');
  const label = document.getElementById('operator-source-chip-text');
  if (label) label.textContent = text;
  if (chip) chip.classList.remove('hidden');
}

async function _opClearSource() {
  const chip = document.getElementById('operator-source-chip');
  if (chip) chip.classList.add('hidden');
  try { await fetch(`${BACKEND}/sources/clear`, { method: 'POST' }); } catch (_) { /* ignore */ }
}

async function _opOpenArtifactFile(filename) {
  if (!operatorState.active || !operatorState.active.artifact_folder) return;
  if (filename.toLowerCase().endsWith('.json')) {
    // No JSON allowlisting in the open-file endpoint; just open the folder.
    return _opOpenArtifactFolder();
  }
  try {
    const res = await fetch(`${BACKEND}/artifacts/open-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        artifact_folder: operatorState.active.artifact_folder,
        filename,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    _opSetStatus(`Opened ${filename}.`, 'ok');
  } catch (err) {
    _opSetStatus(`Could not open ${filename}: ${err.message || err}`, 'err');
  }
}

async function _opOpenArtifactFolder() {
  if (!operatorState.active || !operatorState.active.artifact_folder) {
    _opSetStatus('No active operation.', 'err');
    return;
  }
  try {
    const res = await fetch(`${BACKEND}/artifacts/open-folder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: operatorState.active.artifact_folder }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    _opSetStatus('Output folder opened.', 'ok');
  } catch (err) {
    _opSetStatus(`Could not open folder: ${err.message || err}`, 'err');
  }
}

async function _opUploadDrive() {
  if (!operatorState.active || !operatorState.active.artifact_folder) {
    _opSetStatus('No active operation to upload.', 'err');
    return;
  }
  _opSetStatus('Uploading to Google Drive…');
  try {
    const res = await fetch(`${BACKEND}/google/upload-artifacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: operatorState.active.artifact_folder }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    const path = (data && data.drive_path) || (data && data.drive_folder_name) || 'Drive';
    const files = (data && data.uploaded_files) || [];
    operatorState.drive = {
      drive_path: data.drive_path || '',
      drive_folder_name: data.drive_folder_name || '',
      drive_folder_url: data.drive_folder_url || '',
      uploaded_files: files,
    };
    _opSetStatus(`Uploaded to ${path} (${files.length} files).`, 'ok');
  } catch (err) {
    _opSetStatus(`Upload failed: ${err && err.message ? err.message : err}`, 'err');
  }
}

// Kind -> human label for the email's artifact list. Unknown kinds fall back
// to the raw kind so we never silently mislabel a new artifact type.
const _ARTIFACT_KIND_LABEL = {
  markdown: 'document',
  text: 'document',
  json: 'data file',
  spreadsheet: 'Google Sheet',
  slides: 'Google Slides deck',
  gmail_draft: 'Gmail draft',
  audio: 'audiobook (MP3)',
  drive_folder: 'Drive folder',
  browser: 'opened in browser',
};

// Build the package-summary email from THIS run's real record — NEVER a fixed
// template. Subject + body describe the actual artifacts (names + links), the
// command, and the operation log for this run. Returns { subject, body }.
function _opBuildEmailSummary() {
  const rec = operatorState.finalRecord || {};
  const active = operatorState.active || {};
  const drive = operatorState.drive || null;

  // The ORIGINAL initiating command lives on the final record (set once at
  // intake; a /continue never overwrites it). operatorState.active.command is
  // whatever the LAST start event carried — on a resumed run that's the
  // operator's answer ("Proceed with the research plan"), not the ask.
  const command = ((rec.command || active.command || '') + '').trim() || '(no command captured)';
  const folder = active.artifact_folder || '(unknown local folder)';
  const status = rec.status || 'unknown';
  const sourcesCount = rec.sources_count || 0;
  const artifacts = Array.isArray(rec.artifacts) ? rec.artifacts : [];
  const tools = Array.isArray(rec.tools_used) ? rec.tools_used : [];
  const errors = Array.isArray(rec.errors) ? rec.errors : [];

  const labelFor = (a) => _ARTIFACT_KIND_LABEL[a.kind] || a.kind || 'artifact';
  const isLink = (p) => /^https?:\/\//i.test(p || '');

  // Deliverables = what the run actually produced. The Drive folder and any
  // opened browser tab are locations/actions, not deliverables, so they're
  // excluded from the headline summary (still listed under "Artifacts").
  const deliverables = artifacts.filter((a) => a.kind !== 'drive_folder' && a.kind !== 'browser');

  // Count by label for the one-line summary + subject, e.g.
  // "1 document, 1 Google Slides deck, 1 Google Sheet, 3 Gmail drafts".
  const counts = {};
  for (const a of deliverables) {
    const label = labelFor(a);
    counts[label] = (counts[label] || 0) + 1;
  }
  const summaryPhrase = Object.entries(counts)
    .map(([label, n]) => (n > 1 ? `${n} ${label}s` : `1 ${label}`))
    .join(', ');

  // Subject: accurate to this run — never the old audiobook string.
  const shortCmd = command.length > 60 ? command.slice(0, 57).trim() + '…' : command;
  const subject = deliverables.length
    ? `Ridian Operator — ${shortCmd} (${summaryPhrase})`
    : `Ridian Operator — ${shortCmd} (no file artifacts produced)`;

  // Drive line — only present after a successful upload happened this session.
  let driveLine;
  if (drive && drive.drive_path) {
    driveLine = `Drive:  ${drive.drive_path}` +
      (drive.drive_folder_url ? `\n          ${drive.drive_folder_url}` : '');
  } else if (drive && drive.drive_folder_name) {
    driveLine = `Drive:  ${drive.drive_folder_name}` +
      (drive.drive_folder_url ? `\n          ${drive.drive_folder_url}` : '');
  } else {
    driveLine = 'Drive:  (not uploaded in this session — use "Upload to Google Drive")';
  }

  // Artifact list with names + links (external artifacts carry an http URL).
  const artifactLines = artifacts.length
    ? artifacts.map((a) => {
        const head = `  - ${a.name || '(unnamed)'} [${labelFor(a)}]`;
        return isLink(a.path) ? `${head}\n        ${a.path}` : head;
      }).join('\n')
    : '  (no artifacts were recorded for this run)';

  // Packet coverage — the source titles the research tools persisted, so the
  // reader knows what the packet covered without opening it. Absent on runs
  // that predate the field (falls back to the Sources-gathered count line).
  const sourceTitles = Array.isArray(rec.source_titles)
    ? rec.source_titles.filter(Boolean) : [];

  // Cost, total first: the whole-run ledger is the headline ("what did this
  // actually cost me"), the research reconciliation is the breakdown under it.
  const spend = (typeof rec.spend_usd === 'number') ? rec.spend_usd : null;
  const ceiling = (typeof rec.cost_ceiling_usd === 'number') ? rec.cost_ceiling_usd : null;
  const runCostLine = (spend !== null)
    ? `  Run cost:   ≈$${spend.toFixed(2)}${ceiling !== null ? ` of $${ceiling.toFixed(2)} ceiling` : ' (no ceiling set)'}`
    : null;

  const lines = [
    'Here is the package from your latest Ridian Operator run.',
    '',
    'What I asked Ridian to do',
    `  "${command}"`,
    rec.research_approved ? '  Mid-run approval: you approved the research plan.' : null,
    rec.research_declined ? '  Mid-run answer: you declined the research plan.' : null,
    '',
    `What Ridian produced${summaryPhrase ? ` — ${summaryPhrase}` : ''}`,
    artifactLines,
    ...(sourceTitles.length
      ? ['', 'What the packet covers', ...sourceTitles.map((t) => `  - ${t}`)]
      : []),
    '',
    'Where the files live',
    `  Local:  ${folder}`,
    `  ${driveLine}`,
    '',
    'Run details',
    `  Status:     ${status}`,
    runCostLine,
    rec.reconciliation ? `    Research: ${rec.reconciliation}` : null,
    sourcesCount > 0 ? `  Sources gathered: ${sourcesCount}` : null,
    tools.length ? `  Tools used: ${tools.join(', ')}` : null,
    rec.started_at ? `  Started:    ${rec.started_at}` : null,
    rec.completed_at ? `  Completed:  ${rec.completed_at}` : null,
  ];
  if (errors.length) {
    lines.push('', 'Issues this run', ...errors.map((e) => `  - ${e}`));
  }
  lines.push('', '— Sent from Ridian Command Center.', '');

  const body = lines.filter((line) => line !== null).join('\n');
  return { subject, body };
}

async function _opEmailMe() {
  if (!operatorState.finalRecord) {
    _opSetStatus('Wait for the operation to finish first.', 'err');
    return;
  }
  const { subject, body } = _opBuildEmailSummary();

  // Name the real recipient in the confirm (not "your configured recipient").
  // Prefer the cached settings value; fall back to a fresh /settings fetch so
  // we never show a stale or blank address.
  let recipient = ((cachedSettings && cachedSettings.default_to_email) || '').trim();
  if (!recipient) {
    try {
      const s = await fetch(`${BACKEND}/settings`).then((r) => (r.ok ? r.json() : null));
      if (s) { cachedSettings = s; recipient = String(s.default_to_email || '').trim(); }
    } catch (_) { /* fall through to generic wording */ }
  }
  const who = recipient || 'your configured recipient (set a default in Settings)';

  const ok = window.confirm(`Send this run's package summary email to ${who}?`);
  if (!ok) return;
  _opSetStatus('Sending email…');
  try {
    const res = await fetch(`${BACKEND}/email/send-approved`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject, body }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    const to = data && data.to_email ? ` to ${data.to_email}` : '';
    _opSetStatus(`Email sent${to}.`, 'ok');
  } catch (err) {
    _opSetStatus(`Email failed: ${err && err.message ? err.message : err}`, 'err');
  }
}

/**
 * Rehydrate a completed Operator run from disk into the Operator panel.
 *
 * Called when the user clicks a recent run with workflow === 'operator' in
 * the sidebar. Reads /operations/load on the backend, restores
 * operatorState (active / finalRecord / drive), and re-renders the timeline
 * + artifacts + audio player using the same helpers the live SSE path uses.
 * Missing artifacts surface as warnings instead of silent no-ops.
 */
async function loadOperatorRun(run) {
  if (!run || !run.artifact_folder) return;

  // v6.9.5: same rule as _opNewChat — a thread click from inside a view
  // closes the view (or is refused by the unsaved-settings guard).
  if (!_showWorkspaceView(null)) return;
  // Always land on the Operator surface (welcome view).
  setWorkspaceView('welcome');
  _opResetUI();
  // Composer state is scoped to its chat: switching threads drops any
  // undispatched draft, the ↑/↓ history-walk scratch, and answer mode —
  // input can never leak across chat boundaries. v7.7: a refresh of the
  // SAME run (its live watch) keeps the draft.
  if (!run.refresh) _opResetComposer();
  _opSetAnswerMode(null);

  // Reveal panels even before the fetch resolves so the user has feedback.
  // v7.8: the outputs card shows itself when it has content.
  if (OPERATOR.active) OPERATOR.active.classList.remove('hidden');
  if (OPERATOR.folder) OPERATOR.folder.textContent = run.artifact_folder;
  _opSetStatusDot('running');
  if (OPERATOR.statusLabel) OPERATOR.statusLabel.textContent = 'Loading saved run…';

  // v7.7: the pane's STATUS comes from the run's live state (the session in
  // memory, else the operations store), never from whether its folder could
  // be read — a run has no operation_log.json until it first parks or ends.
  // The 2026-09-24 job run opened before its first park was painted
  // "Failed". An answer for an open the pane has since moved past is dropped.
  const token = ++_opLoadSeq;
  _opStopRunWatch();
  const [loaded, live] = await Promise.all([_opFetchRunFolder(run.artifact_folder), _opFetchLive(run)]);
  if (token !== _opLoadSeq) return;
  const data = loaded.data;
  const liveStatus = live && live.known ? live.status : '';
  const log = data ? data.operation_log : null;
  const folder = (data && data.artifact_folder) || (live && live.artifact_folder) || run.artifact_folder;

  if (!log) {
    // Still running or waiting: shown from memory; its folder loads when written.
    if (liveStatus === 'running' || liveStatus === 'awaiting_input') {
      _opShowRunFromMemory(run, live, folder, token);
      return;
    }
    // Otherwise a real error state with the folder path + an Open folder
    // button — "Failed" only when the run did fail.
    _opRenderRehydrateError(folder, loaded.error
      || "This operator run has no readable operation_log.json. The folder may have been partially written or hand-edited.",
      liveStatus);
    return;
  }

  // Restore state so the Operator action buttons (Open folder, Upload Drive,
  // Email package) work against the reloaded run, not the live session.
  operatorState.active = {
    id: log.id || '',
    artifact_folder: folder,
    command: log.command || '',
    intent: log.intent || '',
  };
  operatorState.finalRecord = log;
  operatorState.drive = null; // unknown — user can re-upload if desired

  // v7.7: the live state wins over what the folder last recorded (a run
  // resumed since its last park is running; a dismissed one is cancelled).
  _opSetStatusDot(liveStatus || log.status || 'completed');

  // Echo the command above the timeline so the operator knows what's loaded.
  // v7.3: a command sent from the Owner Workspace says so instead of "You".
  _opRenderCommandEcho(log.command || run.name || '(no command recorded)',
    log.source === 'owner-workspace' ? 'From Owner Workspace' : 'You');

  // Replay the timeline using the same helper the live SSE path uses.
  (log.steps || []).forEach((step) => _opRenderStep(step));

  // Replay artifacts. For audio, check the presence flag from the backend so
  // a stale log path that no longer exists doesn't show a broken player.
  const artifacts = Array.isArray(log.artifacts) ? log.artifacts : [];
  // v7.8: the reloaded run's outputs are its artifact state (the reply's
  // Gmail action and late-arriving step rows read it).
  operatorState.artifacts = artifacts.filter((a) => a && a.name !== 'operation_log.json');
  artifacts.forEach((a) => {
    if (a.kind === 'audio' && a.name === 'audiobook.mp3' && !data.has_audio) {
      // Don't render an audio artifact if the file is no longer on disk;
      // _opRenderRehydrateWarnings will list it below.
      return;
    }
    _opRenderArtifact(a);
  });

  // Show warnings for anything expected but missing on disk.
  if (Array.isArray(data.missing) && data.missing.length) {
    _opRenderRehydrateWarnings(data.missing);
  }

  // Replay any errors logged at run time. v7.6: an expired run's reason is
  // shown once, on its own card with "Send again", not also as an error.
  const expired = log.expired && typeof log.expired === 'object' ? log.expired : null;
  (log.errors || []).forEach((m) => { if (!expired || m !== expired.message) _opRenderError(m); });

  // v1.2: replay memory proposals. Render ALL of them (proposed + committed
  // + dismissed) so the user can see what happened on prior reviews; only
  // "proposed" rows are still actionable (Confirm/Dismiss buttons stay live).
  const proposals = Array.isArray(log.proposed_memory_updates) ? log.proposed_memory_updates : [];
  proposals.forEach((p) => {
    operatorState.proposals.push(p);
    _opRenderMemoryProposal(p);
  });

  // v1.7: replay the receipt + any open questions (no speaking on reload —
  // voice is for live completions only).
  if (log.receipt) {
    operatorState.receipt = log.receipt;
    _opRenderReceipt(log.receipt);
  }
  // v6.7: reopening a waiting run from the sidebar lands ON the pending
  // question — the LAST need renders interactively and answer mode re-arms
  // with the pending strip, instead of a read-only replay.
  const needs = Array.isArray(log.needs_input) ? log.needs_input : [];
  const stillWaiting = liveStatus ? liveStatus === 'awaiting_input' : !!log.awaiting_input;
  needs.forEach((n, i) => {
    const isLive = stillWaiting && i === needs.length - 1;
    _opRenderNeedsInput(n, isLive);
    if (isLive) {
      _opSetAnswerMode({
        opId: log.id,
        question: n.question,
        buttonsOnly: !!n.buttons_only,
        summary: n.task_summary || '',
      });
    }
  });
  if (expired) _opRenderExpired({ command: log.command || '', message: expired.message || '' });
  // v7.7: a run still going (resumed since its last park) keeps the pane current.
  if (liveStatus === 'running') _opWatchRun(run, operatorState.active.id, token);

  debugLog('operator.rehydrated', {
    id: log.id, status: log.status, sources: log.sources_count,
    has_audio: data.has_audio, missing: data.missing,
  });
}

// v7.7: which folder load / live watch owns the pane. var, not let: the
// job controller at the end of the file bumps it too.
var _opLoadSeq = 0;
var _opRunWatch = null;
const _OP_WATCH_MS = 1500;

async function _opFetchRunFolder(folder) {
  try {
    const res = await fetch(`${BACKEND}/operations/load?artifact_folder=${encodeURIComponent(folder)}`);
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      return { data: null, error: (errBody && errBody.detail) || `HTTP ${res.status}` };
    }
    return { data: await res.json(), error: '' };
  } catch (err) {
    return { data: null, error: err && err.message ? err.message : String(err) };
  }
}

async function _opFetchLive(run) {
  try {
    const qs = `operation_id=${encodeURIComponent(run.id || '')}&artifact_folder=${encodeURIComponent(run.artifact_folder || '')}`;
    const res = await fetch(`${BACKEND}/operations/live?${qs}`);
    return res.ok ? await res.json() : null;
  } catch (_) { return null; }
}

function _opStopRunWatch() {
  if (_opRunWatch) clearTimeout(_opRunWatch);
  _opRunWatch = null;
}

// A run that is alive but has no readable folder yet: shown from what the
// backend holds in memory. A job run in flight is followed live, exactly as
// the auto-open does; a run waiting on the owner shows its question.
function _opShowRunFromMemory(run, live, folder, token) {
  const command = live.command || run.name || '';
  operatorState.active = { id: live.id || run.id || '', artifact_folder: folder, command, intent: '', source: live.source || '' };
  operatorState.finalRecord = null;
  if (OPERATOR.folder) OPERATOR.folder.textContent = folder;
  if (live.source === 'owner-workspace' && live.status === 'running') {
    _jobsOpenLive({ operation_id: operatorState.active.id, command, artifact_folder: folder });
    return;
  }
  _opRenderCommandEcho(command || '(no command recorded)', live.source === 'owner-workspace' ? 'From Owner Workspace' : 'You');
  _opSetStatusDot(live.status);
  if (live.status === 'awaiting_input' && live.pending && live.pending.question) {
    _opRenderNeedsInput(live.pending, true);
    _opSetAnswerMode({
      opId: operatorState.active.id,
      question: live.pending.question,
      buttonsOnly: !!live.pending.buttons_only,
      summary: live.pending.task_summary || '',
    });
    return;
  }
  _opWatchRun(run, operatorState.active.id, token);
}

// Poll the run while it is running; once it parks or ends, load it again
// (from its folder, now written). Stops when the pane shows anything else.
function _opWatchRun(run, id, token) {
  _opStopRunWatch();
  const tick = async () => {
    _opRunWatch = null;
    if (token !== _opLoadSeq || !operatorState.active || operatorState.active.id !== id || operatorState.running) return;
    if (_activeWorkspaceView !== null) { _opRunWatch = setTimeout(tick, _OP_WATCH_MS); return; }
    const live = await _opFetchLive({ ...run, id });
    if (token !== _opLoadSeq || !operatorState.active || operatorState.active.id !== id) return;
    if (!live || (live.known && live.status === 'running')) { _opRunWatch = setTimeout(tick, _OP_WATCH_MS); return; }
    loadOperatorRun({ ...run, id, refresh: true });
  };
  _opRunWatch = setTimeout(tick, _OP_WATCH_MS);
}

function _opRenderCommandEcho(text, who = 'You') {
  if (!OPERATOR.active) return;
  // Reuse a single command-echo node so re-renders don't stack.
  let echo = OPERATOR.active.querySelector('.operator-command-echo');
  if (!echo) {
    echo = document.createElement('div');
    echo.className = 'operator-command-echo';
    // Insert after the active-head, before the timeline.
    const head = OPERATOR.active.querySelector('.operator-active-head');
    if (head && head.nextSibling) {
      OPERATOR.active.insertBefore(echo, head.nextSibling);
    } else {
      OPERATOR.active.appendChild(echo);
    }
  }
  echo.innerHTML = '';
  const label = document.createElement('span');
  label.className = 'operator-command-echo-label';
  label.textContent = who;
  echo.classList.toggle('is-owner-workspace', who !== 'You');
  const body = document.createElement('span');
  body.className = 'operator-command-echo-body';
  body.textContent = text;
  echo.appendChild(label);
  echo.appendChild(body);
}

function _opRenderRehydrateWarnings(missing) {
  if (!OPERATOR.errors || !missing || !missing.length) return;
  OPERATOR.errors.classList.remove('hidden');
  if (!OPERATOR.errors.querySelector('.operator-errors-title')) {
    OPERATOR.errors.innerHTML = `
      <div class="operator-errors-title">Missing artifacts on disk</div>
      <ul class="operator-errors-list"></ul>
    `;
  } else {
    // If the title is for live errors, change it; otherwise keep it.
    const title = OPERATOR.errors.querySelector('.operator-errors-title');
    if (title.textContent.indexOf('Missing') === -1) {
      title.textContent = 'Missing artifacts on disk';
    }
  }
  const ul = OPERATOR.errors.querySelector('.operator-errors-list');
  missing.forEach((entry) => {
    const li = document.createElement('li');
    // The backend composes the full reason (it knows WHY something is
    // missing — local file vs. external link); render it verbatim.
    li.textContent = entry;
    ul.appendChild(li);
  });
}

// v7.7: ``status`` is the run's LIVE state (GET /operations/live). A folder
// that cannot be read says nothing about whether the run failed, so the dot
// shows the run's real state, or "Could not load run" when it is unknown.
function _opRenderRehydrateError(folder, message, status) {
  _opSetStatusDot(status && status !== 'unknown' ? status : 'unknown');
  if (OPERATOR.folder) OPERATOR.folder.textContent = folder || '';
  if (OPERATOR.errors) {
    OPERATOR.errors.classList.remove('hidden');
    OPERATOR.errors.innerHTML = `
      <div class="operator-errors-title">Could not rehydrate this operator run</div>
      <ul class="operator-errors-list">
        <li>${escapeHtml(message || 'Unknown error')}</li>
        <li>Folder: <code>${escapeHtml(folder || '(unknown)')}</code></li>
      </ul>
    `;
  }
  // Show the Files section so the "Open output folder" button is reachable.
  { const files = document.getElementById('operator-files'); if (files) files.classList.remove('hidden'); }
  if (OPERATOR.artifactsList) {
    OPERATOR.artifactsList.innerHTML =
      '<li class="dashboard-empty">No files could be loaded for this run.</li>';
  }
  // Wire activeRunFolder so Open output folder still works even without a log.
  operatorState.active = {
    id: '', artifact_folder: folder || '', command: '', intent: '',
  };
  operatorState.finalRecord = null;
  operatorState.drive = null;
}

// v7.8: the outputs card shows exactly when something in it has content —
// recomputed on any change inside it.
if (OPERATOR.artifactsCard && typeof MutationObserver !== 'undefined') {
  new MutationObserver(_opSyncOutputsCard).observe(OPERATOR.artifactsCard, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'],
  });
}

// Wire up the operator surface (only fires if elements exist).
if (OPERATOR.form) {
  OPERATOR.form.addEventListener('submit', _opSubmit);
}
if (OPERATOR.command) {
  OPERATOR.command.addEventListener('keydown', (e) => {
    // Enter submits (same as clicking Run); Shift+Enter inserts a newline.
    // Ctrl/Cmd+Enter still submits too — plain Enter without Shift covers it.
    // !e.isComposing avoids submitting mid-IME-composition.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); _opSubmit(); }
  });
}
if (OPERATOR.cancelBtn) {
  OPERATOR.cancelBtn.addEventListener('click', () => {
    if (operatorState.abortController) operatorState.abortController.abort();
  });
}
if (OPERATOR.openFolderBtn) OPERATOR.openFolderBtn.addEventListener('click', _opOpenArtifactFolder);
if (OPERATOR.uploadDriveBtn) OPERATOR.uploadDriveBtn.addEventListener('click', _opUploadDrive);
if (OPERATOR.emailMeBtn) OPERATOR.emailMeBtn.addEventListener('click', _opEmailMe);
const _opBackgroundBtn = document.getElementById('operator-background-btn');
if (_opBackgroundBtn) _opBackgroundBtn.addEventListener('click', _opContinueInBackground);
if (OPERATOR.proposalsConfirmAll) {
  OPERATOR.proposalsConfirmAll.addEventListener('click', () => {
    const ids = _opPendingProposalIds();
    if (ids.length) _opCommitProposals({ confirmed: ids });
  });
}
if (OPERATOR.proposalsDismissAll) {
  OPERATOR.proposalsDismissAll.addEventListener('click', () => {
    const ids = _opPendingProposalIds();
    if (ids.length) _opCommitProposals({ dismissed: ids });
  });
}

// v1.7.1: mic (inset in composer), per-reply Read-aloud, settings auto-read
// v6.0 Phase 7: PUSH-TO-TALK. Holding the mic records and releasing
// transcribes; a short press still latches (click to start, click to stop) so
// the keyboard/accessibility path and long dictations both keep working.
const _micBtn = document.getElementById('operator-mic-btn');
if (_micBtn) {
  const HOLD_MS = 350;   // longer than this = a hold, not a click
  let holdTimer = null;
  let isHold = false;

  const beginHold = (e) => {
    if (e && e.button !== undefined && e.button !== 0) return;
    if (_micState.recorder && _micState.recorder.state === 'recording') return;
    isHold = false;
    holdTimer = setTimeout(() => { isHold = true; }, HOLD_MS);
    _opMicToggle();                      // start recording immediately
  };
  const endHold = () => {
    clearTimeout(holdTimer);
    // Released AFTER the hold threshold → push-to-talk: stop and transcribe.
    // Released quickly → latched: leave it recording until the next click.
    if (isHold && _micState.recorder && _micState.recorder.state === 'recording') {
      _micState.recorder.stop();
    }
    isHold = false;
  };

  _micBtn.addEventListener('pointerdown', beginHold);
  _micBtn.addEventListener('pointerup', endHold);
  _micBtn.addEventListener('pointerleave', endHold);
  _micBtn.addEventListener('pointercancel', endHold);
  // Keyboard activation (Enter/Space) fires click with no pointer sequence.
  _micBtn.addEventListener('click', (e) => {
    if (e.detail === 0) _opMicToggle();   // 0 = keyboard, not a mouse click
  });
}

/* v6.0 Phase 7: a command from the global command bar starts a run here. */
if (window.ridian && typeof window.ridian.onRunCommand === 'function') {
  window.ridian.onRunCommand((text) => {
    const command = String(text || '').trim();
    if (!command || !OPERATOR.command) return;
    if (sovereignUI?.active) return;
    if (operatorState.running) {
      // Never silently drop it: leave the text in the composer and say why.
      OPERATOR.command.value = command;
      _opSetStatus('Ridian is still working — your command is in the box, '
                   + 'send it when the current run finishes.', 'err');
      return;
    }
    OPERATOR.command.value = command;
    _opSubmit(new Event('submit'));
  });
}

// Receipt speaker: the SESSION mute (per-chat; resets on new chat/run).
// Muting also stops any reply currently being read.
const _receiptSpeakBtn = document.getElementById('operator-receipt-speak');
if (_receiptSpeakBtn) {
  _receiptSpeakBtn.addEventListener('click', () => {
    // NO dead states: if voice is effectively off for ANY reason (session
    // mute or the Settings master), one click brings it back — including
    // re-enabling the master, because an explicit tap on the speaker IS
    // explicit intent (the old silent no-op here made the button feel
    // broken). When voice is on, a click session-mutes as before.
    if (!_opVoiceEnabled()) {
      if (!_opVoiceMasterOn()) _opSetVoiceMaster(true);
      _opSetSessionMuted(false);
    } else {
      _opSetSessionMuted(true);
    }
  });
  _opSyncSpeakerIcon();   // reflect the effective state on load
}

// Settings → "Read replies aloud automatically" (renderer-local preference;
// not part of the backend settings payload).
/* v4.0: QuickBooks connect/disconnect (Settings). Status-only UI — the
   OAuth consent happens in the system browser via the backend. */
const _qbStatusEl = document.getElementById('settings-qb-status');
function _qbSetStatus(text) { if (_qbStatusEl) _qbStatusEl.textContent = text; }
// Status text always names the environment, and a saved connection that
// belongs to the OTHER environment says so instead of failing later with
// opaque auth errors.
function _qbStatusText(s) {
  const env = s.environment === 'production' ? 'production' : 'sandbox';
  if (s.in_progress) return 'Waiting for the browser sign-in to finish…';
  if (s.environment_mismatch) {
    return `Connected to the other environment — click Connect QuickBooks to reconnect in ${env}.`;
  }
  return s.connected ? `Connected to ${env} (company ${s.realm_id}).` : 'Not connected.';
}
/* ---- Phone companion (v6.9) ---- */
function _companionStatusEl() {
  return document.getElementById('settings-companion-status');
}

async function _companionRefresh() {
  const el = _companionStatusEl();
  if (!el) return;
  try {
    const res = await fetch(`${BACKEND}/companion/status`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const s = await res.json();
    // lan_listening is PROBED (a real connect to our own LAN socket), so
    // the dot means "verified reachable", never "the setting says so".
    _setKeyDot('settings-dot-companion', s.enabled ? (s.lan_listening || null) : null);
    _companionPushStatus(s);
    if (!s.enabled) {
      el.textContent = 'Off — the backend answers this PC only. Checking the box opens the backend on EVERY network interface this PC has (Wi-Fi, Ethernet, VPN and Tailscale alike), not just Wi-Fi. Traffic is plain HTTP, so use it on networks you trust; every device must pair first, and a paired phone still reaches only the brief, obligations, approvals and tasks.';
      return;
    }
    el.innerHTML = '';
    const line = document.createElement('span');
    line.textContent = s.restart_required
      ? 'Enabled but NOT yet listening — restart Ridian to open the listener. It binds every network interface on this PC, not only Wi-Fi. Then on the phone visit: '
      : 'Listening on every network interface on this PC (plain HTTP — trusted networks only). On the phone visit: ';
    el.appendChild(line);
    // Two addresses, two meanings — labelled so it is obvious which to use.
    // The tailnet row appears ONLY when a tailnet was actually detected;
    // no tailnet means no row, never a dead entry.
    const addrs = [
      { url: s.url, label: 'on this network',
        hint: 'works while the phone is on the same Wi-Fi' },
    ];
    if (s.tailnet_url) {
      addrs.push({ url: s.tailnet_url, label: 'from anywhere (Tailscale)',
                   hint: 'works wherever both devices are signed in to Tailscale' });
    }
    addrs.forEach((a) => {
      const row = document.createElement('span');
      row.className = 'settings-companion-addr';
      const b = document.createElement('b');
      b.textContent = a.url || `http://<this PC's IP>:8000/companion`;
      row.appendChild(b);
      const tag = document.createElement('span');
      tag.className = 'settings-companion-addr-tag';
      tag.textContent = ` — ${a.label}`;
      tag.title = a.hint;
      row.appendChild(tag);
      el.appendChild(row);
    });
    if (s.pairing_locked) {
      const warn = document.createElement('span');
      warn.textContent = ' · pairing LOCKED after wrong codes — generate a new code to unlock';
      el.appendChild(warn);
    }
    (s.devices || []).forEach((d) => {
      const row = document.createElement('span');
      row.className = 'settings-companion-device';
      // v6.9.10: three "Pixel 7"s must read apart — pairing date always,
      // last-seen when known (day-persisted, so it survives restarts),
      // and an honest "never seen" otherwise. Unseen-45d+ pairings are
      // pruned automatically at the next pairing-code generation.
      const paired = String(d.created_iso || '').slice(0, 10);
      const seen = d.last_seen_iso
        ? `last seen ${d.last_seen_iso.slice(0, 16).replace('T', ' ')}`
        : 'never seen';
      row.textContent = ` · ${d.name} (paired ${paired} · ${seen}) `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-ghost btn-compact';
      btn.textContent = 'Revoke';
      btn.addEventListener('click', async () => {
        if (!window.confirm(`Revoke "${d.name}"? The phone will need a new pairing code.`)) return;
        try {
          await fetch(`${BACKEND}/companion/revoke`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ device_id: d.id }),
          });
        } catch (_e) { /* refresh shows the truth either way */ }
        _companionRefresh();
      });
      row.appendChild(btn);
      el.appendChild(row);
    });
  } catch (_e) {
    el.textContent = '';                       // backend not up — stay quiet
  }
}

// v6.9.7: push-notification status — honest in BOTH directions. A working
// setup names the subscribed phones and the last delivery; a broken one
// names the failure (push service unreachable, expired subscription, no
// HTTPS). A notification system that quietly stops working is the worst
// kind of fake success, so the error line always wins the sentence.
function _companionPushStatus(s) {
  const pushEl = document.getElementById('settings-push-status');
  if (!pushEl) return;
  const p = s.push || {};
  if (!s.enabled) {
    pushEl.textContent = p.enabled
      ? 'Waiting on the phone companion above — enable it first.'
      : '';
    return;
  }
  if (!p.enabled) {
    pushEl.textContent = 'Off — the PC never contacts the phone. Turning this on notifies paired phones when an obligation comes due, an approval stages, or a run parks on a question. Nothing else notifies.';
    return;
  }
  const bits = [];
  bits.push(p.subscribed_devices
    ? `${p.subscribed_devices} phone${p.subscribed_devices > 1 ? 's' : ''} subscribed`
    : 'no phone subscribed yet — open the companion on the phone at the HTTPS address and tap "Enable on this phone"');
  if (s.https_url) {
    bits.push(`push needs the HTTPS address: ${s.https_url}`);
  } else if (s.https_error) {
    bits.push(`HTTPS unavailable: ${s.https_error}`);
  }
  if (p.last_error) {
    bits.push(`PUSH PROBLEM: ${p.last_error}`);
  } else if (p.last_success_iso) {
    bits.push(`last delivered ${p.last_success_iso.slice(0, 16).replace('T', ' ')}`);
  }
  pushEl.textContent = bits.join(' · ');
}

const _companionCodeBtn = document.getElementById('settings-companion-code');
if (_companionCodeBtn) {
  _companionCodeBtn.addEventListener('click', async () => {
    const el = _companionStatusEl();
    try {
      const res = await fetch(`${BACKEND}/companion/pairing-code`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      if (el) el.textContent = `Pairing code: ${data.code} — valid 10 minutes, single use. Type it on the phone at the companion page.`;
    } catch (err) {
      if (el) el.textContent = `Could not generate a code: ${err && err.message ? err.message : err}`;
    }
  });
}

// QBO's dot IS verified state: a connected token in the matching
// environment was validated live at connect time (companyinfo probe).
function _qbSetDot(s) {
  _setKeyDot('settings-dot-qbo',
    s ? (s.connected && !s.environment_mismatch ? true
         : (s.environment_mismatch || s.flow_error ? false : null))
      : null);
}
async function _qbRefreshStatus() {
  try {
    const s = await fetch(`${BACKEND}/quickbooks/status`).then((r) => (r.ok ? r.json() : null));
    if (s) { _qbSetStatus(_qbStatusText(s)); _qbSetDot(s); }
  } catch (_) { /* backend not up */ }
}
// v4.3 two-phase connect — same pattern as connectGoogleDrive: the desktop
// opens the consent URL (window.open → shell.openExternal); we poll status
// and surface every failure. A click may never be a silent no-op.
const _qbConnectBtn = document.getElementById('settings-qb-connect');
let _qbPollTimer = null;
let _qbConnecting = false;   // true from Connect click until the flow ends
function _qbStopPoll() {
  if (_qbPollTimer) { clearInterval(_qbPollTimer); _qbPollTimer = null; }
  _qbConnecting = false;
}
if (_qbConnectBtn) {
  _qbConnectBtn.addEventListener('click', async () => {
    _qbStopPoll();
    _qbConnecting = true;
    // ONE ACTION: paste Client ID + Secret, click Connect, done. Persist
    // whatever the fields hold right now (the exact Save write path — blank
    // secret still means "keep the stored one"), then start OAuth with the
    // just-saved values. No Save → close → reopen → Connect dance.
    _qbSetStatus('Saving credentials…');
    const saved = await saveSettings();
    if (!saved) {
      _qbConnecting = false;
      _qbSetStatus('Credentials could not be saved — see the message at the bottom of Settings, then try again.');
      return;
    }
    const s = cachedSettings || {};
    if (!s.quickbooks_client_id || !s.quickbooks_client_secret_configured) {
      _qbConnecting = false;
      // Friendly precheck — the backend's "not set" error is unreachable
      // from this button: with filled fields they were just saved above,
      // and with missing ones the user gets told exactly what to do.
      _qbSetStatus('Enter both the Client ID and Client Secret above, then click Connect.');
      return;
    }
    _qbSetStatus('Opening your browser for QuickBooks sign-in…');
    try {
      const res = await fetch(`${BACKEND}/quickbooks/connect`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
      if (!data.auth_url) throw new Error('Backend did not return a sign-in URL.');
      window.open(data.auth_url);
      _qbSetStatus('Complete the sign-in in your browser…');
      let waited = 0;
      let pollFails = 0;
      _qbPollTimer = setInterval(async () => {
        waited += 2;
        try {
          const s = await fetch(`${BACKEND}/quickbooks/status`).then((r) => (r.ok ? r.json() : null));
          if (!s) return;
          pollFails = 0;
          // While THIS flow is pending, `connected` may still describe the
          // PREVIOUS token — success is only judged once the flow ends.
          if (s.in_progress) {
            if (waited >= 310) {
              _qbStopPoll();
              _qbSetStatus('Connect timed out. If no browser window opened, try again.');
            }
            return;
          }
          _qbStopPoll();
          _qbSetDot(s);
          if (s.flow_error) { _qbSetStatus(`Connect failed: ${s.flow_error}`); return; }
          if (s.connected && !s.environment_mismatch) { _qbSetStatus(_qbStatusText(s)); return; }
          _qbSetStatus('Connect did not complete — try again.');
        } catch (_) {
          // Transient poll failure — keep waiting, but not forever: a dead
          // backend must not leave the flow (and _qbConnecting) stuck.
          pollFails += 1;
          if (pollFails >= 3) {
            _qbStopPoll();
            _qbSetStatus('Backend became unreachable during Connect — restart the app and try again.');
          }
        }
      }, 2000);
    } catch (err) {
      _qbConnecting = false;
      _qbSetStatus(`Connect failed: ${err && err.message ? err.message : err}`);
    }
  });
  _qbRefreshStatus();
}
const _qbDisconnectBtn = document.getElementById('settings-qb-disconnect');
if (_qbDisconnectBtn) {
  _qbDisconnectBtn.addEventListener('click', async () => {
    try { await fetch(`${BACKEND}/quickbooks/disconnect`, { method: 'POST' }); } catch (_) {}
    _qbRefreshStatus();
  });
}

/* v4.7: "saved" is a claim — Test is proof. Saves the form first (same
   one-action pattern as Connect QuickBooks: paste → Test just works), then
   makes ONE free live call and reports the provider's actual verdict. */
function _wireKeyTest(btnId, statusId, endpoint, dotId) {
  const btn = document.getElementById(btnId);
  const status = document.getElementById(statusId);
  if (!btn || !status) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    _setKeyDot(dotId, null);
    status.className = 'field-hint';
    status.textContent = 'Saving, then testing against the live API…';
    try {
      const saved = await saveSettings();
      if (!saved) { status.textContent = '✗ Could not save settings — fix the error at the bottom first.'; return; }
      const res = await fetch(`${BACKEND}${endpoint}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
      status.className = data.ok ? 'field-hint is-ok' : 'field-hint';
      status.textContent = (data.ok ? '✓ ' : '✗ ') + data.detail;
      _setKeyDot(dotId, !!data.ok);
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      status.textContent = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
        ? '✗ Backend is not reachable.' : `✗ Test failed: ${msg}`;
      _setKeyDot(dotId, false);
    } finally { btn.disabled = false; }
  });
}
_wireKeyTest('settings-test-anthropic', 'settings-test-anthropic-status', '/settings/test-anthropic', 'settings-dot-anthropic');
_wireKeyTest('settings-test-openai', 'settings-test-openai-status', '/settings/test-openai', 'settings-dot-openai');
// v7.0: Twilio — the test reads the Account resource; it never sends a text.
_wireKeyTest('settings-test-twilio', 'settings-twilio-status', '/settings/test-twilio', 'settings-dot-twilio');

/* v5.0 Phase 2: Drive + Gmail as first-class Settings rows. One Google
   sign-in covers both; each row verifies ITS service with a real API call
   (dots are Test-proven only, same contract as the key rows). */
async function _googleRowTest(kind) {
  const dotId = `settings-dot-${kind}`;
  const statusEl = document.getElementById(`settings-${kind}-status`);
  _setKeyDot(dotId, null);
  if (statusEl) { statusEl.className = ''; statusEl.textContent = 'Testing against the live API…'; }
  try {
    const res = await fetch(`${BACKEND}/google/test-${kind}`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
    _setKeyDot(dotId, !!data.ok);
    if (statusEl) {
      statusEl.className = data.ok ? 'is-ok' : '';
      statusEl.textContent = (data.ok ? '✓ ' : '✗ ') + data.detail;
    }
  } catch (err) {
    _setKeyDot(dotId, false);
    const msg = err && err.message ? err.message : String(err);
    if (statusEl) statusEl.textContent = /Failed to fetch|NetworkError|ECONNREFUSED/i.test(msg)
      ? '✗ Backend is not reachable.' : `✗ ${msg}`;
  }
}

// v6.0 Phase 4: Calendar joins Drive + Gmail — one Google sign-in, three
// rows, each verified by its own real API call.
const GOOGLE_ROWS = ['drive', 'gmail', 'calendar'];

async function _googleRowsRefresh() {
  const buttons = GOOGLE_ROWS
    .map((k) => [k, document.getElementById(`settings-${k}-conn`)])
    .filter(([, btn]) => btn);
  if (!buttons.length) return;
  try {
    const s = await fetch(`${BACKEND}/google/status`).then((r) => (r.ok ? r.json() : null));
    if (!s) return;
    const label = s.connected ? 'Disconnect' : 'Connect';
    const note = s.connected
      ? `Connected as ${s.email || 'your account'} — Test to verify.`
      : 'Not connected.';
    for (const [kind, btn] of buttons) {
      btn.textContent = label;
      const n = document.getElementById(`settings-${kind}-note`);
      if (n) n.textContent = note;
    }
  } catch (_) { /* backend not up */ }
}

async function _googleConnToggle(statusId) {
  const statusEl = document.getElementById(statusId);
  const report = (t) => { if (statusEl) { statusEl.className = ''; statusEl.textContent = t; } };
  let connected = false;
  try {
    const s = await fetch(`${BACKEND}/google/status`).then((r) => (r.ok ? r.json() : null));
    connected = !!(s && s.connected);
  } catch (_) { /* treat as not connected */ }
  if (connected) {
    if (!window.confirm('Disconnect Google? Drive, Gmail AND Calendar share one sign-in — all disconnect, and the saved token is deleted from this machine.')) return;
    try { await fetch(`${BACKEND}/google/disconnect`, { method: 'POST' }); } catch (_) {}
    GOOGLE_ROWS.forEach((k) => _setKeyDot(`settings-dot-${k}`, null));
    report('Disconnected.');
    _googleRowsRefresh();
    return;
  }
  _googleTwoPhaseConnect(report, () => {
    _googleRowsRefresh();
    // Verified dots via one real call per service.
    GOOGLE_ROWS.forEach((k) => _googleRowTest(k));
  });
}

GOOGLE_ROWS.forEach((kind) => {
  const testBtn = document.getElementById(`settings-test-${kind}`);
  if (testBtn) testBtn.addEventListener('click', () => _googleRowTest(kind));
  const connBtn = document.getElementById(`settings-${kind}-conn`);
  if (connBtn) connBtn.addEventListener('click', () => _googleConnToggle(`settings-${kind}-status`));
});

// Owner Snapshot v1 (PC only): one click writes the allowlisted export and
// the status line names the exact file. Nothing leaves this machine.
const _snapshotBtn = document.getElementById('settings-export-snapshot');
if (_snapshotBtn) {
  _snapshotBtn.addEventListener('click', async () => {
    const status = document.getElementById('settings-export-snapshot-status');
    _snapshotBtn.disabled = true;
    if (status) status.textContent = 'Exporting…';
    try {
      const res = await fetch(`${BACKEND}/owner-snapshot/export`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      const s = data.summary || {};
      if (status) {
        status.textContent = `Saved ${data.path} — ${s.recentWork || 0} operations, `
          + `${s.approvalsPending || 0} pending approvals, ${s.obligationsDue || 0} obligations due. `
          + 'Nothing was uploaded.';
      }
    } catch (err) {
      if (status) status.textContent = `Export failed: ${err.message}`;
    } finally {
      _snapshotBtn.disabled = false;
    }
  });
}

/* ---- Owner Workspace sync (v7.1; one-click Connect v7.2) ---- */
// The backend does the syncing (sync_service.py); this shows its state in
// the Settings block and the rail line, and drives Connect / Disconnect.
// Connect (v7.2) starts a browser approval: the backend asks the site for a
// pairing request, this opens the approval page in the default browser
// (main.js hands every window.open to shell.openExternal) and shows the code
// to match, and the backend polls the site until the token arrives. The
// polling secret never reaches this page. Pasting a token lives under
// Advanced; the pasted value never lingers in the DOM: the field is cleared
// on success, on cancel and on close. Every call is loopback-only.
let _owsState = null;
let _owsPairTimer = null;
let _owsPairUrl = '';

function _owsAgo(iso) {
  const t = Date.parse(iso || '');
  if (!Number.isFinite(t)) return '';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

function _owsDisconnectedText(reason) {
  switch (reason) {
    case 'unauthorized':
      return 'Disconnected — the Owner Workspace refused this device’s token (revoked or expired), so Ridian stopped sending. Choose Connect to approve this PC again.';
    case 'expired':
      return 'Disconnected — this device’s token expired before it could be renewed. Choose Connect to approve this PC again.';
    case 'unreadable':
      return 'Disconnected — the saved token can’t be read by this Windows account. Choose Connect to approve this PC again.';
    default:
      return 'Disconnected. Ridian is not sending the Owner Workspace updates.';
  }
}

function _owsRender(s) {
  if (!s) return;
  _owsState = s;
  const label = s.label || 'this PC';
  let text;
  let railText;
  let dot = null;
  if (s.connected) {
    const ago = _owsAgo(s.last_success_iso);
    text = `Connected as ${label}`;
    railText = 'Owner Workspace';
    if (s.up_to_date) {
      // v7.2: the site holds this PC's current state; unchanged content is
      // not sent again, so "checked" is the freshest honest time.
      const checked = _owsAgo(s.last_checked_iso || s.last_success_iso);
      text += ' · up to date' + (checked ? ` · checked ${checked}` : '');
      railText += ' · up to date';
      dot = true;
    } else if (ago) {
      text += ` · last sync ${ago}`;
      railText += ` · synced ${ago}`;
      dot = true;
    } else {
      text += ' · waiting for the first sync';
      railText += ' · waiting for the first sync';
    }
    if (s.last_error) {
      text += ` · ${s.last_error}`;
      railText += ' · sync delayed';
      dot = false;
    }
  } else if (s.status === 'disconnected') {
    text = _owsDisconnectedText(s.disconnected_reason);
    railText = 'Owner Workspace · disconnected';
    if (s.disconnected_reason && s.disconnected_reason !== 'operator') dot = false;
  } else {
    text = 'Not connected. Choose Connect and approve this PC in your browser.';
    railText = 'Owner Workspace · not connected';
  }
  const status = document.getElementById('settings-ows-status');
  if (status) status.textContent = text;
  // v7.3 Ridian Jobs: only while connected; never the command text.
  const jobsLine = document.getElementById('settings-ows-jobs');
  if (jobsLine) {
    const jobs = s.connected && s.jobs ? s.jobs : null;
    jobsLine.textContent = jobs && jobs.text ? jobs.text + (jobs.last_error ? ` · ${jobs.last_error}` : '') : '';
    jobsLine.classList.toggle('is-err', !!jobs && jobs.state === 'not_allowed');
  }
  const note = document.getElementById('settings-ows-note');
  if (note) {
    const site = s.connected ? s.site : s.configured_site;
    note.textContent = site && site !== s.default_site
      ? `Sends a read-only summary to ${site}.`
      : 'Keeps ridiantechnologies.com/owner current with a read-only summary.';
  }
  _setKeyDot('settings-dot-ows', dot);
  const connectBtn = document.getElementById('settings-ows-connect');
  if (connectBtn) connectBtn.disabled = !!s.connected;
  const tokenBtn = document.getElementById('settings-ows-token');
  if (tokenBtn) tokenBtn.disabled = !!s.connected;
  const disconnectBtn = document.getElementById('settings-ows-disconnect');
  if (disconnectBtn) disconnectBtn.disabled = !s.connected;
  const rail = document.getElementById('rail-ows-status');
  if (rail) {
    rail.textContent = railText;
    rail.title = text;
    rail.classList.toggle('is-err', dot === false);
  }
}

async function _owsRefresh() {
  try {
    const res = await fetch(`${BACKEND}/owner-workspace/status`);
    if (!res.ok) return null;
    const s = await res.json();
    _owsRender(s);
    return s;
  } catch (_) { return null; /* backend not up — keep the last known line */ }
}

function _owsModalKeydown(e) {
  // Captured on window so Escape closes only the open dialog, never the
  // Settings view underneath it.
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  const pair = document.getElementById('ows-pair-modal');
  if (pair && !pair.classList.contains('hidden')) _owsCancelPairing();
  else _owsCloseToken();
}

function _owsShowModal(id, show) {
  const modal = document.getElementById(id);
  if (!modal) return null;
  modal.classList.toggle('hidden', !show);
  modal.setAttribute('aria-hidden', show ? 'false' : 'true');
  if (show) window.addEventListener('keydown', _owsModalKeydown, true);
  else window.removeEventListener('keydown', _owsModalKeydown, true);
  return modal;
}

function _owsPairStatus(text, isErr) {
  const status = document.getElementById('ows-pair-status');
  if (status) { status.textContent = text; status.className = isErr ? 'modal-status is-err' : 'modal-status'; }
}

function _owsOpenApprovalPage() {
  // Only an http(s) page; the backend already checked it is the configured
  // site's own approval page.
  if (/^https?:\/\//i.test(_owsPairUrl)) window.open(_owsPairUrl, '_blank', 'noopener');
}

function _owsStopPairWatch() {
  if (_owsPairTimer) { clearInterval(_owsPairTimer); _owsPairTimer = null; }
}

function _owsClosePairing() {
  _owsStopPairWatch();
  _owsPairUrl = '';
  _owsShowModal('ows-pair-modal', false);
  const btn = document.getElementById('settings-ows-connect');
  if (btn && !btn.disabled) btn.focus();
}

// Step 1 of Connect: ask the backend to start a browser approval, open the
// page, show the code, then watch the status until it resolves.
async function _owsConnect() {
  const btn = document.getElementById('settings-ows-connect');
  const status = document.getElementById('settings-ows-status');
  if (btn) btn.disabled = true;
  if (status) status.textContent = 'Starting a secure approval on the Owner Workspace…';
  let data = {};
  try {
    const res = await fetch(`${BACKEND}/owner-workspace/connect/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: '' }),
    });
    data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `HTTP ${res.status}`);
  } catch (err) {
    if (status) status.textContent = err && err.message ? err.message : String(err);
    if (btn) btn.disabled = false;
    return;
  }
  _owsPairUrl = String(data.verifyUrl || '');
  const code = document.getElementById('ows-pair-code');
  if (code) code.textContent = data.userCode || '';
  const cancel = document.getElementById('ows-pair-cancel');
  if (cancel) cancel.textContent = 'Cancel';
  const reopen = document.getElementById('ows-pair-reopen');
  if (reopen) reopen.disabled = false;
  _owsPairStatus('Waiting for approval in your browser…', false);
  _owsShowModal('ows-pair-modal', true);
  _owsOpenApprovalPage();
  if (btn) btn.disabled = false;
  _owsStopPairWatch();
  _owsPairTimer = setInterval(_owsPairTick, 2000);
}

async function _owsPairTick() {
  const s = await _owsRefresh();
  if (!s) return;
  const p = s.pairing;
  if (s.connected && (!p || p.state === 'approved')) {
    _owsClosePairing();
    const status = document.getElementById('settings-ows-status');
    if (status) status.textContent = `Connected as ${s.label || 'this PC'}. The first sync goes out in a few seconds.`;
    return;
  }
  if (!p || p.state === 'waiting') return;
  // denied / expired / failed / cancelled: say why, stop watching.
  _owsStopPairWatch();
  _owsPairStatus(p.detail || 'The approval did not complete. Choose Connect to try again.', true);
  const cancel = document.getElementById('ows-pair-cancel');
  if (cancel) cancel.textContent = 'Close';
  const reopen = document.getElementById('ows-pair-reopen');
  if (reopen) reopen.disabled = true;
}

async function _owsCancelPairing() {
  const watching = !!_owsPairTimer;
  _owsClosePairing();
  if (!watching) return;
  try {
    await fetch(`${BACKEND}/owner-workspace/connect/cancel`, { method: 'POST' });
  } catch (_) { /* the backend's own 10-minute limit still ends it */ }
  _owsRefresh();
}

function _owsOpenToken() {
  const modal = document.getElementById('ows-token-modal');
  if (!modal) return;
  const code = document.getElementById('ows-token-code');
  const label = document.getElementById('ows-token-label');
  const status = document.getElementById('ows-token-status');
  if (code) code.value = '';
  if (label) label.value = (_owsState && (_owsState.label || _owsState.default_label)) || '';
  if (status) { status.textContent = ''; status.className = 'modal-status'; }
  _owsShowModal('ows-token-modal', true);
  if (code) code.focus();
}

function _owsCloseToken() {
  const code = document.getElementById('ows-token-code');
  if (code) code.value = '';
  if (!_owsShowModal('ows-token-modal', false)) return;
  const btn = document.getElementById('settings-ows-token');
  if (btn && !btn.disabled) btn.focus();
}

async function _owsSubmitToken(e) {
  if (e) e.preventDefault();
  const code = document.getElementById('ows-token-code');
  const label = document.getElementById('ows-token-label');
  const status = document.getElementById('ows-token-status');
  const submit = document.getElementById('ows-token-submit');
  if (!code || !code.value.trim()) {
    if (status) { status.textContent = 'Paste the device token first.'; status.className = 'modal-status is-err'; }
    return;
  }
  if (submit) submit.disabled = true;
  if (status) { status.textContent = 'Connecting…'; status.className = 'modal-status'; }
  try {
    const res = await fetch(`${BACKEND}/owner-workspace/connect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code.value, label: label ? label.value : '' }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `HTTP ${res.status}`);
    code.value = '';
    _owsRender(data);
    _owsCloseToken();
  } catch (err) {
    if (status) {
      status.textContent = err && err.message ? err.message : String(err);
      status.className = 'modal-status is-err';
    }
  } finally {
    if (submit) submit.disabled = false;
  }
}

async function _owsDisconnect() {
  const label = (_owsState && _owsState.label) || 'this PC';
  if (!window.confirm(`Disconnect ${label} from the Owner Workspace? Ridian stops sending it updates until you connect again.`)) return;
  const btn = document.getElementById('settings-ows-disconnect');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch(`${BACKEND}/owner-workspace/disconnect`, { method: 'POST' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `HTTP ${res.status}`);
    _owsRender(data);
    const status = document.getElementById('settings-ows-status');
    if (status && data.detail) status.textContent = data.detail;
  } catch (err) {
    const status = document.getElementById('settings-ows-status');
    if (status) status.textContent = `Could not disconnect: ${err && err.message ? err.message : err}`;
    _owsRefresh();
  }
}

const _owsConnectBtn = document.getElementById('settings-ows-connect');
if (_owsConnectBtn) _owsConnectBtn.addEventListener('click', _owsConnect);
const _owsDisconnectBtn = document.getElementById('settings-ows-disconnect');
if (_owsDisconnectBtn) _owsDisconnectBtn.addEventListener('click', _owsDisconnect);
const _owsTokenBtn = document.getElementById('settings-ows-token');
if (_owsTokenBtn) _owsTokenBtn.addEventListener('click', _owsOpenToken);
const _owsTokenForm = document.getElementById('ows-token-form');
if (_owsTokenForm) _owsTokenForm.addEventListener('submit', _owsSubmitToken);
['ows-token-close', 'ows-token-cancel'].forEach((id) => {
  const b = document.getElementById(id);
  if (b) b.addEventListener('click', _owsCloseToken);
});
['ows-pair-close', 'ows-pair-cancel'].forEach((id) => {
  const b = document.getElementById(id);
  if (b) b.addEventListener('click', _owsCancelPairing);
});
const _owsReopenBtn = document.getElementById('ows-pair-reopen');
if (_owsReopenBtn) _owsReopenBtn.addEventListener('click', _owsOpenApprovalPage);
_owsRefresh();
setInterval(_owsRefresh, 60000);

const _voiceChk = document.getElementById('settings-voice-replies');
if (_voiceChk) {
  _voiceChk.checked = _opVoiceMasterOn();
  _voiceChk.addEventListener('change', () => _opSetVoiceMaster(_voiceChk.checked));
}
// v2.3: attach a PDF as the grounding source (composer button + hidden picker).
// v2.4: single "+" add-source menu. Extensible surface — to add a future input
// type (image, other file), add a menu item with a new data-add-action in the
// HTML and a matching handler here; no toolbar redesign needed.
const _OP_ADD_ACTIONS = {
  pdf: _opAttachPdfClick,
  text: _opPasteAsSource,
};

function _opCloseAddMenu() {
  const btn = document.getElementById('operator-add-btn');
  const menu = document.getElementById('operator-add-menu');
  if (menu) menu.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

function _opOpenAddMenu() {
  const btn = document.getElementById('operator-add-btn');
  const menu = document.getElementById('operator-add-menu');
  if (!btn || !menu) return;
  menu.classList.remove('hidden');
  btn.setAttribute('aria-expanded', 'true');
  const first = menu.querySelector('.operator-add-item:not([disabled])');
  if (first) first.focus();
}

(function _opWireAddMenu() {
  const btn = document.getElementById('operator-add-btn');
  const menu = document.getElementById('operator-add-menu');
  const wrap = document.getElementById('operator-add-wrap');
  if (!btn || !menu || !wrap) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (menu.classList.contains('hidden')) _opOpenAddMenu(); else _opCloseAddMenu();
  });
  btn.addEventListener('keydown', (e) => {
    if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && menu.classList.contains('hidden')) {
      e.preventDefault();
      _opOpenAddMenu();
    } else if (e.key === 'Escape') {
      _opCloseAddMenu();
    }
  });

  // Selection → run the action + close.
  menu.querySelectorAll('.operator-add-item').forEach((item) => {
    item.addEventListener('click', () => {
      const fn = _OP_ADD_ACTIONS[item.getAttribute('data-add-action')];
      _opCloseAddMenu();
      btn.focus();
      if (typeof fn === 'function') fn();
    });
  });

  // Keyboard navigation within the menu.
  menu.addEventListener('keydown', (e) => {
    const items = Array.from(menu.querySelectorAll('.operator-add-item:not([disabled])'));
    if (!items.length) return;
    const idx = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); (items[idx + 1] || items[0]).focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); (items[idx - 1] || items[items.length - 1]).focus(); }
    else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
    else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); _opCloseAddMenu(); btn.focus(); }
  });

  // Close on outside-click.
  document.addEventListener('click', (e) => {
    if (!menu.classList.contains('hidden') && !wrap.contains(e.target)) _opCloseAddMenu();
  });
})();
const _pdfInput = document.getElementById('operator-pdf-input');
if (_pdfInput) {
  _pdfInput.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';   // allow re-selecting the same file
    if (f) _opHandlePdfFile(f);
  });
}
/* v6.0 Phase 6: drag-and-drop document intake onto the composer. Same
   handler as the file picker, so a paused run's grounding question is
   answered by a drop exactly as it is by a pick. */
(function _wireDocumentDrop() {
  const zone = document.querySelector('.operator-command-wrap') || document.querySelector('.operator-main');
  if (!zone) return;
  const ACCEPT = /\.(pdf|docx|txt|md)$/i;
  const over = (on) => zone.classList.toggle('is-drop-target', on);
  ['dragenter', 'dragover'].forEach((evt) => {
    zone.addEventListener(evt, (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      over(true);
    });
  });
  ['dragleave', 'dragend'].forEach((evt) => {
    zone.addEventListener(evt, (e) => { if (e.target === zone) over(false); });
  });
  zone.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    over(false);
    const file = e.dataTransfer.files[0];
    if (!ACCEPT.test(file.name)) {
      _opSetStatus(`I can read PDF, .docx, .txt and .md — not ${file.name}.`, 'err');
      return;
    }
    _opHandlePdfFile(file);
  });
  // A file dropped anywhere ELSE must not make the browser navigate to it.
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => e.preventDefault());
})();

const _sourceChipClear = document.getElementById('operator-source-chip-clear');
if (_sourceChipClear) _sourceChipClear.addEventListener('click', _opClearSource);
/* v6.7: pending-strip affordances — cancel, and answer-vs-new-task. */
const _pendingCancelBtn = document.getElementById('operator-pending-cancel');
if (_pendingCancelBtn) _pendingCancelBtn.addEventListener('click', _opCancelPendingTask);
const _pendingSendAnswerBtn = document.getElementById('operator-pending-send-answer');
if (_pendingSendAnswerBtn) {
  _pendingSendAnswerBtn.addEventListener('click', () => {
    // The operator confirmed: the typed text IS the answer. Re-submit with
    // the bypass token set (pendingDecisionText === command skips the ask).
    document.getElementById('operator-pending-decision').classList.add('hidden');
    _opSetStatus('');
    _opSubmit(new Event('submit'));
  });
}
const _pendingNewTaskBtn = document.getElementById('operator-pending-new-task');
if (_pendingNewTaskBtn) {
  _pendingNewTaskBtn.addEventListener('click', async () => {
    // Explicit start-over: cancel the pending task, then run the typed
    // text as a fresh command.
    const command = (OPERATOR.command && OPERATOR.command.value || '').trim();
    document.getElementById('operator-pending-decision').classList.add('hidden');
    await _opCancelPendingTask();
    if (command && OPERATOR.command) {
      OPERATOR.command.value = command;
      _opSubmit(new Event('submit'));
    }
  });
}

const _answerChipClear = document.getElementById('operator-answer-chip-clear');
if (_answerChipClear) {
  _answerChipClear.addEventListener('click', () => {
    _opSetAnswerMode(null);
    _opSetStatus('Next message starts a new command.', 'ok');
  });
}

// Send arrow: greyed until the field has text (and no run in flight).
if (OPERATOR.command) {
  OPERATOR.command.addEventListener('input', () => {
    // v3.8 barge-in: the first character typed (new command OR answer mode —
    // same composer) yields the floor. Stops the current read only; the
    // next run's voice starts fresh. Not a mute.
    if (!sovereignUI?.active) _opStopSpeaking();
    _opUpdateSendEnabled();
  });
}
_opUpdateSendEnabled();

// Example chips populate the textarea.
document.querySelectorAll('[data-operator-example]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const text = btn.getAttribute('data-operator-example') || '';
    if (OPERATOR.command) {
      OPERATOR.command.value = text;
      OPERATOR.command.focus();
      _opUpdateSendEnabled();
    }
  });
});


/* ============================================================ */
/*                   v1.5 — single-pane extras                  */
/* ============================================================ */
/* Three pieces of glue, all surgical:
 *   1. The Memory link at the foot of the rail (v7.6: was the context strip)
 *   2. History slide-in panel triggered by the top-bar icon
 *   3. Command-history shell behavior (↑/↓) in the command box
 *   plus: top-bar Settings + History buttons wiring, status-pill
 *   auto-hide is purely CSS (.is-up). Backend status changes drop the
 *   .is-up class when degraded so the pill reappears.
 */

/* ----- 1. The Memory link (v7.6: the rail's utility links) ----- */

// v1.7 fix: look elements up at call time instead of at module-eval time.
// setWorkspaceView('welcome') runs during INITIAL LOAD — *before* this part
// of the file has evaluated — so a module-level const here was in its
// temporal dead zone on the first call, threw, got swallowed by the
// try/catch, and the Memory counts never appeared until after the first run.
function _ctxGetEls() {
  return {
    memoryBtn:    document.getElementById('operator-context-memory'),
    memoryValue:  document.getElementById('operator-context-memory-value'),
  };
}

function _fmtRelativeShort(iso) {
  if (!iso) return '';
  let when;
  try { when = new Date(iso); } catch (_) { return ''; }
  const diffSec = (Date.now() - when.getTime()) / 1000;
  if (!isFinite(diffSec) || diffSec < 0) return '';
  if (diffSec < 60)     return `${Math.floor(diffSec)}s ago`;
  if (diffSec < 3600)   return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400)  return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

async function loadOperatorContextStrip() {
  const els2 = _ctxGetEls();
  if (!els2.memoryBtn) return;
  // Memory counts: one fetch hits the existing /memory/summary endpoint.
  // v6.1: retried until the backend answers. "empty — click to add" is a
  // CLAIM about the store, so it is only ever shown once the backend has
  // actually reported zeros; an unreachable backend says so instead.
  const m = await _railFetchWithRetry(`${BACKEND}/memory/summary`);
  let text = 'unavailable';
  if (m !== null) {
    const parts = [];
    if (m.contacts) parts.push(`${m.contacts} contacts`);
    if (m.facts) parts.push(`${m.facts} facts`);
    if (m.open_follow_ups) parts.push(`${m.open_follow_ups} follow-ups`);
    text = parts.length ? parts.join(' · ') : 'empty — click to add';
  }
  if (els2.memoryValue) els2.memoryValue.textContent = text;
  els2.memoryBtn.title = `Memory — ${text}`;
}

{
  const els2 = _ctxGetEls();
  if (els2.memoryBtn) {
    els2.memoryBtn.addEventListener('click', () => openMemoryModal('contacts'));
  }
}

// v1.7: this is the only doorway into Memory in single-pane mode, so its
// counts must be present from the first paint — not only after the first run. The
// initial setWorkspaceView('welcome') call ran before this section evaluated
// (and was no-op'd by its try/catch), so kick it once now that everything is
// defined.
loadOperatorContextStrip();

/* ----- 2. History slide-in panel ----- */

const _historyEls = {
  panel:      document.getElementById('history-panel'),
  list:       document.getElementById('history-panel-list'),
  closeBtn:   document.getElementById('history-close-btn'),
  topbarBtn:  document.getElementById('topbar-history-btn'),
};

function _historyOpen() {
  if (!_historyEls.panel) return;
  _historyEls.panel.classList.remove('hidden');
  _historyEls.panel.setAttribute('aria-hidden', 'false');
  _historyFill();
  document.addEventListener('keydown', _historyKeydown);
}
function _historyClose() {
  if (!_historyEls.panel) return;
  _historyEls.panel.classList.add('hidden');
  _historyEls.panel.setAttribute('aria-hidden', 'true');
  document.removeEventListener('keydown', _historyKeydown);
}
function _historyKeydown(e) {
  if (e.key === 'Escape') { e.preventDefault(); _historyClose(); }
}
async function _historyFill() {
  if (!_historyEls.list) return;
  _historyEls.list.innerHTML = '<li class="history-panel-empty">Loading…</li>';
  try {
    const res = await fetch(`${BACKEND}/operations/recent?limit=30`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const ops = (data && data.operations) || [];
    if (!ops.length) {
      _historyEls.list.innerHTML =
        '<li class="history-panel-empty">No operations yet. Run one from the command box.</li>';
      return;
    }
    _historyEls.list.innerHTML = '';
    ops.forEach((op) => {
      const li = document.createElement('li');
      li.className = 'history-panel-item';
      const cmd = (op.command || '(no command)').split(/\r?\n/)[0];
      const rel = _fmtRelativeShort(op.completed_at);
      const status = (op.status || 'unknown').toLowerCase();
      const sCls = status === 'completed' ? 'is-completed'
                 : status === 'partial'   ? 'is-partial'
                 : status === 'failed'    ? 'is-failed'
                 : '';
      li.innerHTML = `
        <span class="history-panel-item-cmd"></span>
        <span class="history-panel-item-meta">
          <span class="history-panel-item-status ${sCls}"></span>
          <span class="history-panel-item-when"></span>
        </span>
      `;
      li.querySelector('.history-panel-item-cmd').textContent = cmd;
      li.querySelector('.history-panel-item-status').textContent = status;
      li.querySelector('.history-panel-item-when').textContent = rel;
      li.addEventListener('click', () => {
        _historyClose();
        if (op.artifact_folder) {
          loadOperatorRun({ artifact_folder: op.artifact_folder, name: cmd, id: op.id || '' });
        }
      });
      _historyEls.list.appendChild(li);
    });
  } catch (err) {
    _historyEls.list.innerHTML = `<li class="history-panel-empty">Could not load history: ${escapeHtml(err.message || String(err))}</li>`;
  }
}
if (_historyEls.topbarBtn) _historyEls.topbarBtn.addEventListener('click', _historyOpen);
if (_historyEls.closeBtn) _historyEls.closeBtn.addEventListener('click', _historyClose);

/* ----- 2b. v2.7: sidebar chat list + search + new chat + settings ----- */

let _railOps = [];   // last-fetched operations, filtered client-side by search

/* v2.8: projects — select one to file new runs under it AND filter the chat
   list to it. Selection persists across restarts via localStorage. */
const _ACTIVE_PROJECT_KEY = 'ridian.activeProject';
let _railProjects = [];
let _activeProjectId = (() => {
  try { return window.localStorage.getItem(_ACTIVE_PROJECT_KEY) || ''; }
  catch (_) { return ''; }
})();

function _railActiveFolder() {
  return (operatorState.active && operatorState.active.artifact_folder) || '';
}

/* v3.6: background-run registry + notifications. Every run is detached
   server-side already; this watches the ones the operator explicitly
   backgrounded and notifies on the two contract outcomes — done (green) or
   needs attention (amber: parked at a gate, or failed). Registry persists in
   localStorage so badges survive view switches and app restarts. */
const _BG_RUNS_KEY = 'ridian.bgRuns';
let _bgRuns = (() => {
  try { return JSON.parse(window.localStorage.getItem(_BG_RUNS_KEY) || '{}') || {}; }
  catch (_) { return {}; }
})();
// shape: { [operationId]: 'running' | 'done' | 'attn' } — 'done'/'attn' are
// unseen badges, cleared when the run is opened.

function _bgSave() {
  try { window.localStorage.setItem(_BG_RUNS_KEY, JSON.stringify(_bgRuns)); } catch (_) {}
}

function _bgRegister(id) {
  if (!id || _bgRuns[id]) return;
  _bgRuns[id] = 'running';
  _bgSave();
}

function _bgClearSeen(id) {
  if (!id || !_bgRuns[id] || _bgRuns[id] === 'running') return;
  delete _bgRuns[id];
  _bgSave();
}

// Terminal statuses → badge flavor. awaiting_input = parked at a gate
// ("needs attention — paused at approval"); failed/partial need eyes too.
const _BG_TERMINAL = { completed: 'done', partial: 'attn', failed: 'attn', awaiting_input: 'attn' };

function _bgNotify(op, outcome) {
  const cmd = (op.command || '(run)').split(/\r?\n/)[0].slice(0, 70);
  const body = outcome === 'done'
    ? `Done: ${cmd} — artifacts are ready.`
    : (op.status === 'awaiting_input'
      ? `Needs attention: ${cmd} — paused at an approval. Open it to answer.`
      : `Needs attention: ${cmd} — ${op.status}.`);
  _opSetStatus(body, outcome === 'done' ? 'ok' : 'err');
  // OS-level toast (Electron supports the HTML5 Notification API) — reaches
  // the operator even with the app minimized. Failures fall back silently to
  // the in-app status + badge, which were already delivered above.
  try {
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') {
        new Notification('Ridian Operator', { body });
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().then((p) => {
          if (p === 'granted') new Notification('Ridian Operator', { body });
        });
      }
    }
  } catch (_) { /* in-app toast + badge already shown */ }
}

async function _bgPollTick() {
  const watching = Object.keys(_bgRuns).filter((id) => _bgRuns[id] === 'running');
  if (!watching.length) return;
  let ops = [];
  try {
    const res = await fetch(`${BACKEND}/operations/recent?limit=50`);
    if (!res.ok) return;
    ops = ((await res.json()) || {}).operations || [];
  } catch (_) { return; }
  let changed = false;
  watching.forEach((id) => {
    const op = ops.find((o) => o.id === id);
    if (!op) return;
    const outcome = _BG_TERMINAL[op.status];
    if (!outcome) return;
    _bgRuns[id] = outcome;
    changed = true;
    _bgNotify(op, outcome);
  });
  if (changed) {
    _bgSave();
    _railThreadsFill();   // refresh rows so badges + labels appear
  }
}
setInterval(_bgPollTick, 10000);

// "Continue in background": detach the VIEW (the backend task already is),
// flag the run so save_memory parks instead of writing, and watch it.
async function _opContinueInBackground() {
  const id = operatorState.active && operatorState.active.id;
  if (!id) return;
  try {
    await fetch(`${BACKEND}/operations/${encodeURIComponent(id)}/background`, { method: 'POST' });
  } catch (_) { /* flag is best-effort; the watch below still works */ }
  _bgRegister(id);
  _opNewChat();
  _opSetStatus("Running in background — you'll be notified when it finishes or needs you.", 'ok');
}

// v7.6: a run parked on a question or an approval, or a background run whose
// unseen outcome needs a look (the amber badge).
function _railNeedsAttention(op) {
  return !!op && (op.status === 'awaiting_input' || _bgRuns[op.id] === 'attn');
}

function _railRenderThreads() {
  const list = document.getElementById('rail-threads');
  if (!list) return;
  const q = ((document.getElementById('rail-search') || {}).value || '').trim().toLowerCase();
  let ops = _railOps;
  if (_activeProjectId) {
    // A selected PROJECT shows all descendants: its own chats plus its
    // sub-folders' chats (exactly one level deep, capped in the backend).
    // A selected SUB-FOLDER has no children, so this narrows to it alone.
    const ids = new Set([_activeProjectId]);
    _railProjects.forEach((p) => {
      if ((p.parent_id || '') === _activeProjectId) ids.add(p.id);
    });
    ops = _railOps.filter((op) => ids.has(op.project_id || '') || _jobsPinned(op));
  }
  // v7.5: a job run that has not saved a record yet (it just started) still
  // gets its row, at the top, from the "claimed" notice.
  if (_jobsActiveRun && !_railOps.some((op) => op.id === _jobsActiveRun.id)) {
    ops = [_jobsActiveRun, ...ops];
  }
  if (q) ops = ops.filter((op) => (op.command || '').toLowerCase().includes(q));
  const terminal = ops.filter((op) => op.status === 'failed' || op.status === 'cancelled');
  const lbl = document.getElementById('rail-hide-terminal-label');
  if (lbl) lbl.textContent = 'Hide failed & cancelled' + (terminal.length ? ` (${terminal.length})` : '');
  // v7.6: the toggle lives in the closed filter panel; its effect shows on the filter line.
  const note = document.getElementById('rail-filter-note');
  if (note) note.textContent = _railHideTerminal && terminal.length ? `· ${terminal.length} hidden` : '';
  if (_railHideTerminal && terminal.length) {
    ops = ops.filter((op) => op.status !== 'failed' && op.status !== 'cancelled');
  }
  // v7.6: what needs the owner comes first; recency order otherwise.
  ops = [...ops.filter(_railNeedsAttention), ...ops.filter((op) => !_railNeedsAttention(op))];
  list.innerHTML = '';
  // v6.1: only a backend that has ANSWERED may produce an empty state.
  if (_railThreadsState !== RAIL_STATE.READY) {
    const li = document.createElement('li');
    const loading = _railThreadsState === RAIL_STATE.LOADING;
    li.className = loading ? 'rail-threads-loading' : 'rail-threads-unavailable';
    li.textContent = loading ? 'Loading…'
      : "Can't reach the backend — operations are unavailable.";
    list.appendChild(li);
    return;
  }
  if (!ops.length) {
    const li = document.createElement('li');
    li.className = 'rail-threads-empty';
    li.textContent = q ? 'No operations match.'
      : _activeProjectId ? 'No operations in this project yet.'
      : 'No operations yet.';
    list.appendChild(li);
    return;
  }
  const activeFolder = _railActiveFolder();
  ops.forEach((op) => {
    const li = document.createElement('li');
    li.className = 'rail-thread';
    li.setAttribute('data-op-id', op.id || '');
    if (op.artifact_folder && op.artifact_folder === activeFolder) li.classList.add('is-active');
    const cmd = (op.command || '(no command)').split(/\r?\n/)[0];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rail-thread-btn';
    btn.title = cmd;
    const label = document.createElement('span');
    label.className = 'rail-thread-cmd';
    label.textContent = cmd;
    const when = document.createElement('span');
    when.className = 'rail-thread-when';
    when.textContent = _fmtRelativeShort(op.completed_at);
    // v3.6: a parked run says so instead of a timestamp — background or not.
    if (op.status === 'awaiting_input') {
      when.textContent = 'needs attention';
      when.classList.add('rail-thread-attn');
    }
    btn.appendChild(label);
    btn.appendChild(when);
    // v7.3 Ridian Jobs: a command the owner sent from the Owner Workspace.
    if (op.source === 'owner-workspace') {
      const from = document.createElement('span');
      from.className = 'rail-thread-source';
      from.textContent = 'From Owner Workspace';
      btn.appendChild(from);
      btn.title = `${cmd} — From Owner Workspace`;
    }
    // v3.6: unseen background outcome → dot badge (green done, amber attn).
    const bgState = _bgRuns[op.id];
    if (bgState === 'done' || bgState === 'attn') {
      const dot = document.createElement('span');
      dot.className = 'rail-badge ' + (bgState === 'done' ? 'rail-badge-done' : 'rail-badge-attn');
      dot.title = bgState === 'done'
        ? 'Background run finished — artifacts ready'
        : 'Background run needs your attention';
      btn.appendChild(dot);
    }
    btn.addEventListener('click', () => {
      if (op.artifact_folder) {
        _bgClearSeen(op.id);   // opening the run consumes its badge
        loadOperatorRun({ artifact_folder: op.artifact_folder, name: cmd, id: op.id || '' });
        list.querySelectorAll('.rail-thread.is-active').forEach((n) => n.classList.remove('is-active'));
        li.classList.add('is-active');
      }
    });
    li.appendChild(btn);
    // v3.4: move-chat menu (hover "⋯") — files this chat into a project or
    // sub-folder via the existing assign endpoint. Never touches folders.
    if (op.id) {
      const move = document.createElement('button');
      move.type = 'button';
      move.className = 'rail-thread-move';
      move.title = 'Move to project / sub-folder';
      move.setAttribute('aria-label', 'Move chat to a project or sub-folder');
      move.textContent = '⋯';
      move.addEventListener('click', (e) => {
        e.stopPropagation();
        _railShowMoveMenu(op, li);
      });
      li.appendChild(move);
    }
    list.appendChild(li);
  });
}

/* v3.4: move-chat destination menu — "(No project)", each project, and its
   sub-folders indented as "Parent / Child". One menu at a time; closes on
   outside click or Escape. */
let _railMoveMenuEl = null;

function _railCloseMoveMenu() {
  if (_railMoveMenuEl) { _railMoveMenuEl.remove(); _railMoveMenuEl = null; }
  document.removeEventListener('click', _railCloseMoveMenu);
  document.removeEventListener('keydown', _railMoveMenuKeydown);
}

function _railMoveMenuKeydown(e) {
  if (e.key === 'Escape') _railCloseMoveMenu();
}

function _railShowMoveMenu(op, anchorLi) {
  _railCloseMoveMenu();
  const menu = document.createElement('div');
  menu.className = 'rail-move-menu';
  const dests = [{ id: '', label: '(No project)' }];
  _railProjects.filter((p) => !(p.parent_id || '')).forEach((t) => {
    dests.push({ id: t.id, label: t.name });
    _railProjects.forEach((c) => {
      if ((c.parent_id || '') === t.id) {
        dests.push({ id: c.id, label: `${t.name} / ${c.name}`, sub: true });
      }
    });
  });
  const current = op.project_id || '';
  dests.forEach((d) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'rail-move-menu-item' + (d.sub ? ' is-sub' : '');
    item.textContent = d.id === current ? `✓ ${d.label}` : d.label;
    if (d.id === current) {
      item.classList.add('is-current');
      item.disabled = true;
    } else {
      item.addEventListener('click', async (e) => {
        e.stopPropagation();
        _railCloseMoveMenu();
        await _railMoveChat(op, d.id, d.label);
      });
    }
    menu.appendChild(item);
  });
  anchorLi.appendChild(menu);
  _railMoveMenuEl = menu;
  // Deferred so the opening click doesn't immediately close the menu.
  setTimeout(() => {
    document.addEventListener('click', _railCloseMoveMenu);
    document.addEventListener('keydown', _railMoveMenuKeydown);
  }, 0);
}

async function _railMoveChat(op, projectId, destLabel) {
  try {
    const res = await fetch(`${BACKEND}/operations/${encodeURIComponent(op.id)}/project`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error((data && data.detail) || `HTTP ${res.status}`);
    }
    await _railThreadsFill();   // re-fetch ops → threads + counts re-render
    _folderArtifactsRefresh();  // filing changed → the folder view did too
    _opSetStatus(projectId ? `Moved to ${destLabel}.` : 'Removed from its project.', 'ok');
  } catch (err) {
    _opSetStatus(`Couldn't move chat: ${err && err.message ? err.message : err}`, 'err');
  }
}

/* v3.5: read-only folder-artifact view — every artifact from every run filed
   under the selected folder, grouped by run, open/reveal only. The card
   lives and dies with _activeProjectId (the same selection that filters
   chats), and a parent rolls up its sub-folders by the same rule. */

async function _folderArtifactsRefresh() {
  const card = document.getElementById('folder-artifacts-card');
  if (!card) return;
  if (!_activeProjectId) { card.classList.add('hidden'); return; }
  let data = null;
  try {
    const res = await fetch(
      `${BACKEND}/operator/projects/${encodeURIComponent(_activeProjectId)}/artifacts`);
    if (res.ok) data = await res.json();
  } catch (_) { /* backend not up yet — leave as-is */ }
  // Guard against a slow response landing after the selection changed.
  if (!data || data.project_id !== _activeProjectId) {
    if (!_activeProjectId) card.classList.add('hidden');
    return;
  }
  _folderArtifactsRender(card, data);
}

function _folderArtifactsRender(card, data) {
  const title = document.getElementById('folder-artifacts-title');
  const body = document.getElementById('folder-artifacts-body');
  if (!title || !body) return;
  const active = _railProjects.find((p) => p.id === _activeProjectId);
  const parent = active && (active.parent_id || '')
    ? _railProjects.find((p) => p.id === active.parent_id) : null;
  const path = active ? (parent ? `${parent.name} / ${active.name}` : active.name) : 'this folder';
  const n = data.artifacts || 0;
  const c = data.chats || 0;
  title.textContent = `Files in ${path} — `
    + (n === 1 ? '1 file' : `${n} files`)
    + ` from ${c === 1 ? '1 operation' : `${c} operations`}`;
  body.innerHTML = '';
  if (!data.runs || !data.runs.length) {
    const empty = document.createElement('div');
    empty.className = 'folder-artifacts-empty';
    empty.textContent = 'No artifacts yet in this folder.';
    body.appendChild(empty);
    card.classList.remove('hidden');
    return;
  }
  data.runs.forEach((run) => {
    const group = document.createElement('div');
    group.className = 'folder-artifacts-group';
    const head = document.createElement('div');
    head.className = 'folder-artifacts-group-head';
    const cmd = (run.command || '(no command)').split(/\r?\n/)[0];
    const label = document.createElement('span');
    label.className = 'folder-artifacts-group-cmd';
    label.textContent = cmd;
    label.title = run.command || '';
    const meta = document.createElement('span');
    meta.className = 'folder-artifacts-group-meta';
    meta.textContent = _fmtRelativeShort(run.completed_at)
      + (run.sub_folder_name ? ` · ${run.sub_folder_name}` : '');
    const openFolder = document.createElement('button');
    openFolder.type = 'button';
    openFolder.className = 'operator-artifact-open';
    openFolder.textContent = 'Open folder';
    openFolder.addEventListener('click', () => _folderArtifactsOpenFolder(run));
    head.appendChild(label);
    head.appendChild(meta);
    head.appendChild(openFolder);
    group.appendChild(head);
    const ul = document.createElement('ul');
    ul.className = 'operator-artifacts-list folder-artifacts-list';
    run.artifacts.forEach((art) => ul.appendChild(_folderArtifactRow(run, art)));
    group.appendChild(ul);
    body.appendChild(group);
  });
  card.classList.remove('hidden');
}

function _folderArtifactRow(run, art) {
  const li = document.createElement('li');
  li.className = 'operator-artifact-item';
  const extKind = OPERATOR_EXTERNAL_KINDS[art.kind];
  const metaLine = extKind ? extKind.meta : art.kind;
  li.innerHTML = `
    <span class="operator-artifact-icon" aria-hidden="true">${escapeHtml(_opIconForKind(art.kind))}</span>
    <span>
      <span class="operator-artifact-name">${escapeHtml(art.name)}</span>
      <span class="operator-artifact-meta">${escapeHtml(metaLine)}</span>
    </span>
  `;
  if (art.missing) {
    const chip = document.createElement('span');
    chip.className = 'folder-artifact-missing';
    chip.textContent = 'missing';
    chip.title = 'This file is no longer on disk.';
    li.appendChild(chip);
  } else if (extKind && art.path && art.path.startsWith('http')) {
    const a = document.createElement('a');
    a.className = 'operator-artifact-open';
    a.textContent = extKind.label;
    a.href = art.path;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    li.appendChild(a);
  } else {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'operator-artifact-open';
    btn.textContent = 'Open';
    btn.addEventListener('click', () => _folderArtifactOpenFile(run, art));
    li.appendChild(btn);
  }
  return li;
}

async function _folderArtifactOpenFile(run, art) {
  // JSON logs and any file the open-file allowlist rejects fall back to
  // revealing the run folder — the button never dead-ends.
  if ((art.name || '').toLowerCase().endsWith('.json')) {
    return _folderArtifactsOpenFolder(run);
  }
  try {
    const res = await fetch(`${BACKEND}/artifacts/open-file`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder, filename: art.name }),
    });
    if (res.status === 400) return _folderArtifactsOpenFolder(run);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error((d && d.detail) || `HTTP ${res.status}`);
    }
  } catch (err) {
    _opSetStatus(`Couldn't open ${art.name}: ${err && err.message ? err.message : err}`, 'err');
  }
}

async function _folderArtifactsOpenFolder(run) {
  try {
    const res = await fetch(`${BACKEND}/artifacts/open-folder`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ artifact_folder: run.artifact_folder }),
    });
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      throw new Error((d && d.detail) || `HTTP ${res.status}`);
    }
  } catch (err) {
    _opSetStatus(`Couldn't open folder: ${err && err.message ? err.message : err}`, 'err');
  }
}

/* v6.1 COLD START — "still loading" is not "empty".
   On a fresh launch the renderer paints before the backend it just spawned
   is listening, so the first /operations/recent fetch throws. The old code
   swallowed that and returned, leaving the markup's hardcoded "No chats
   yet." on screen — a claim the backend had never made. Nothing re-fetched
   until a run finished, which is why running any command "fixed" it.

   Now each rail data source carries an explicit state: 'loading' until the
   backend answers, 'ready' once it has (only then may an empty state
   appear), or 'unavailable' after the retries are exhausted — the same
   unknown-is-not-zero contract the morning brief uses. */
const RAIL_STATE = { LOADING: 'loading', READY: 'ready', UNAVAILABLE: 'unavailable' };
let _railThreadsState = RAIL_STATE.LOADING;
// v6.9.4: one-click clutter filter — hides chats whose run ended failed or
// cancelled. NEVER hides awaiting_input (a parked run is work to do) or
// completed (history is the point of the list). Per-machine preference.
const _HIDE_TERMINAL_KEY = 'ridian.hideTerminalRuns';
let _railHideTerminal = false;
try { _railHideTerminal = localStorage.getItem(_HIDE_TERMINAL_KEY) === '1'; } catch (_e) { /* storage off */ }
const _railHideTerminalChk = document.getElementById('rail-hide-terminal');
if (_railHideTerminalChk) {
  _railHideTerminalChk.checked = _railHideTerminal;
  _railHideTerminalChk.addEventListener('change', () => {
    _railHideTerminal = _railHideTerminalChk.checked;
    try { localStorage.setItem(_HIDE_TERMINAL_KEY, _railHideTerminal ? '1' : '0'); } catch (_e) { /* storage off */ }
    _railRenderThreads();
  });
}
let _railProjectsState = RAIL_STATE.LOADING;

// Backend boot is normally under a second; keep retrying past that before
// admitting defeat, with a widening gap so a slow start still resolves.
const _RAIL_RETRY_MS = [300, 600, 1200, 2000, 3000, 5000, 8000, 10000];

async function _railFetchWithRetry(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch (_) { /* backend not listening yet */ }
    if (attempt >= _RAIL_RETRY_MS.length) return null;   // genuinely unavailable
    await new Promise((r) => setTimeout(r, _RAIL_RETRY_MS[attempt]));
  }
}

// Cross-device operations sync: refresh the rail without restarting Electron.
let _railSyncBusy = false;
async function _railSyncRecent() {
  if (_railSyncBusy || document.hidden) return;
  _railSyncBusy = true;
  try {
    const res = await fetch(`${BACKEND}/operations/recent?limit=30`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !Array.isArray(data.operations)) throw new Error('Invalid operations response');
    _railOps = data.operations;
    _railThreadsState = RAIL_STATE.READY;
    _railRenderThreads();
    _railRenderProjects();
  } catch (_) {
    // Preserve the last known operations; a temporary outage is not an empty inbox.
    if (_railThreadsState !== RAIL_STATE.READY) {
      _railThreadsState = RAIL_STATE.UNAVAILABLE;
      _railRenderThreads();
    }
  } finally {
    _railSyncBusy = false;
  }
}
setInterval(_railSyncRecent, 5000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) _railSyncRecent();
});
window.addEventListener('focus', _railSyncRecent);

async function _railThreadsFill() {
  const data = await _railFetchWithRetry(`${BACKEND}/operations/recent?limit=30`);
  if (data === null) {
    _railThreadsState = RAIL_STATE.UNAVAILABLE;
    _railRenderThreads();
    return;
  }
  if (!data || !Array.isArray(data.operations)) {
    _railThreadsState = RAIL_STATE.UNAVAILABLE;
    _railRenderThreads();
    return;
  }
  _railOps = data.operations;
  _railThreadsState = RAIL_STATE.READY;   // the backend has now SPOKEN
  _railRenderThreads();
  _railRenderProjects();   // per-project chat counts derive from _railOps
}

// New chat: abort any in-flight run, clear the thread, fresh composer.
function _opNewChat() {
  if (sovereignUI?.busy) return;
  // v6.9.5: nav goes WHERE YOU CLICKED, whatever view is up. Route through
  // the manager so an open Settings/Brief/etc. closes (and the unsaved-
  // settings guard can refuse) BEFORE the chat pane is touched. This was
  // the "New chat does nothing inside Settings" bug: the reset ran fine,
  // against a display:none chat pane.
  if (!_showWorkspaceView(null)) return;
  if (operatorState.abortController) {
    try { operatorState.abortController.abort(); } catch (_) {}
  }
  _opResetSessionMute();   // v3.8: fresh chat, voice back on by default
  _opResetUI();
  operatorState.active = null;
  operatorState.finalRecord = null;
  if (OPERATOR.active) OPERATOR.active.classList.add('hidden');
  _opResetComposer();
  _opSetAnswerMode(null);
  if (OPERATOR.command) OPERATOR.command.focus();
  const list = document.getElementById('rail-threads');
  if (list) list.querySelectorAll('.rail-thread.is-active').forEach((n) => n.classList.remove('is-active'));
}

function _opProjectChipUpdate() {
  const chip = document.getElementById('operator-project-chip');
  const label = document.getElementById('operator-project-chip-text');
  const active = _railProjects.find((p) => p.id === _activeProjectId);
  if (!chip || !label) { _railProjectCurrentUpdate(active); return; }
  if (active) {
    // v3.4: a sub-folder shows its full path — "Parent / Sub-folder".
    const parent = (active.parent_id || '')
      ? _railProjects.find((p) => p.id === active.parent_id) : null;
    const path = parent ? `${parent.name} / ${active.name}` : active.name;
    label.textContent = `Filing new runs under: ${path}`;
    chip.classList.remove('hidden');
  } else {
    chip.classList.add('hidden');
  }
  _railProjectCurrentUpdate(active);
}

// v7.6: the rail's project filter line names the selection.
function _railProjectCurrentUpdate(active) {
  const current = document.getElementById('rail-project-current');
  if (!current) return;
  const parent = active && (active.parent_id || '')
    ? _railProjects.find((p) => p.id === active.parent_id) : null;
  current.textContent = active ? (parent ? `${parent.name} / ${active.name}` : active.name) : 'All operations';
}

function _railSelectProject(projectId) {
  // v6.9.5: selecting a project is navigation too — its chats and folder
  // panel live in the chat pane, so an open view closes (or the unsaved-
  // settings guard refuses and the selection stands unchanged).
  if (!_showWorkspaceView(null)) return;
  // Clicking the active project again deselects (back to All chats).
  _activeProjectId = projectId === _activeProjectId ? '' : (projectId || '');
  try { window.localStorage.setItem(_ACTIVE_PROJECT_KEY, _activeProjectId); } catch (_) {}
  // v7.6: a filter choice gives the list its height back.
  const panel = document.getElementById('rail-projects-panel');
  if (panel) panel.open = false;
  _railRenderProjects();
  _railRenderThreads();
  _opProjectChipUpdate();
  _folderArtifactsRefresh();   // v3.5: the folder view follows the selection
}

function _railRenderProjects() {
  const list = document.getElementById('rail-projects');
  if (!list) return;
  list.innerHTML = '';
  // v6.1: same contract — no "No projects yet." until the backend says so.
  if (_railProjectsState !== RAIL_STATE.READY) {
    const li = document.createElement('li');
    const loading = _railProjectsState === RAIL_STATE.LOADING;
    li.className = loading ? 'rail-threads-loading' : 'rail-threads-unavailable';
    li.textContent = loading ? 'Loading…'
      : "Can't reach the backend — projects unknown, not none.";
    list.appendChild(li);
    return;
  }
  // "All chats" pseudo-entry — active when no project is selected.
  const all = document.createElement('li');
  all.className = 'rail-thread' + (!_activeProjectId ? ' is-active' : '');
  const allBtn = document.createElement('button');
  allBtn.type = 'button';
  allBtn.className = 'rail-thread-btn';
  allBtn.innerHTML = '<span class="rail-thread-cmd">All operations</span>';
  allBtn.addEventListener('click', () => _railSelectProject(''));
  all.appendChild(allBtn);
  list.appendChild(all);

  /* v3.4: one level of sub-folders. Top-level projects always render; a
     project's sub-folders render indented beneath it while it (or one of its
     sub-folders) is selected. Parent counts roll up their children. */
  const chatCount = (pid) => _railOps.filter((op) => (op.project_id || '') === pid).length;
  const childrenOf = (pid) => _railProjects.filter((p) => (p.parent_id || '') === pid);
  const activeProj = _railProjects.find((p) => p.id === _activeProjectId) || null;
  // The top-level project whose sub-tree is open: the selection itself, or
  // the selection's parent when a sub-folder is active.
  const openTopId = activeProj ? ((activeProj.parent_id || '') || activeProj.id) : '';

  const mkRow = (proj, { sub = false, count, meta }) => {
    const li = document.createElement('li');
    li.className = 'rail-thread' + (sub ? ' rail-subfolder' : '')
      + (proj.id === _activeProjectId ? ' is-active' : '');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rail-thread-btn';
    btn.title = proj.name;
    const label = document.createElement('span');
    label.className = 'rail-thread-cmd';
    label.textContent = proj.name;
    const metaEl = document.createElement('span');
    metaEl.className = 'rail-thread-when';
    metaEl.textContent = meta !== undefined ? meta
      : (count === 1 ? '1 operation' : `${count} operations`);
    btn.appendChild(label);
    btn.appendChild(metaEl);
    btn.addEventListener('click', () => _railSelectProject(proj.id));
    li.appendChild(btn);
    return li;
  };

  _railProjects.filter((p) => !(p.parent_id || '')).forEach((p) => {
    const kids = childrenOf(p.id);
    const total = chatCount(p.id) + kids.reduce((n, k) => n + chatCount(k.id), 0);
    const li = mkRow(p, { count: total });
    // "+ sub-folder" appears ONLY on the selected top-level row — the header
    // "+" keeps creating top-level projects, so nesting is always explicit.
    if (p.id === _activeProjectId) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'rail-subfolder-add';
      add.title = `New sub-folder in ${p.name}`;
      add.setAttribute('aria-label', `New sub-folder in ${p.name}`);
      add.textContent = '+';
      add.addEventListener('click', (e) => {
        e.stopPropagation();
        _railShowSubfolderInput(p, li);
      });
      li.appendChild(add);
    }
    list.appendChild(li);
    if (p.id === openTopId) {
      kids.forEach((k) => list.appendChild(mkRow(k, { sub: true, count: chatCount(k.id) })));
    }
  });
}

/* v3.4: inline sub-folder creation under the selected project row — same
   Enter-creates / Escape-cancels pattern as the top-level project input. */
function _railShowSubfolderInput(parent, afterLi) {
  const existing = document.getElementById('rail-subfolder-name');
  if (existing) existing.closest('li').remove();
  const li = document.createElement('li');
  li.className = 'rail-subfolder-input-row';
  const input = document.createElement('input');
  input.id = 'rail-subfolder-name';
  input.className = 'rail-search';
  input.type = 'text';
  input.placeholder = `Sub-folder in ${parent.name}… (Enter)`;
  input.maxLength = 60;
  input.autocomplete = 'off';
  input.spellcheck = false;
  li.appendChild(input);
  afterLi.after(li);
  input.focus();
  input.addEventListener('keydown', async (e) => {
    if (e.key === 'Escape') { li.remove(); return; }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    try {
      await _railCreateProject(name, parent.id);
      li.remove();
    } catch (err) {
      _opSetStatus(`Couldn't create sub-folder: ${err && err.message ? err.message : err}`, 'err');
    }
  });
  input.addEventListener('blur', () => {
    if (!input.value.trim()) li.remove();
  });
}

async function _railProjectsFill() {
  const data = await _railFetchWithRetry(`${BACKEND}/operator/projects`);
  if (data === null) {
    _railProjectsState = RAIL_STATE.UNAVAILABLE;
    _railRenderProjects();
    return;
  }
  _railProjectsState = RAIL_STATE.READY;
  try {
    _railProjects = data.projects || [];
    // A stale persisted selection (project deleted / fresh state) falls back
    // to All chats rather than filtering everything to nothing.
    if (_activeProjectId && !_railProjects.some((p) => p.id === _activeProjectId)) {
      _activeProjectId = '';
    }
    _railRenderProjects();
    _opProjectChipUpdate();
    _folderArtifactsRefresh();   // v3.5: restore the folder view on boot
  } catch (_) { /* backend not up yet */ }
}

async function _railCreateProject(name, parentId = '') {
  const res = await fetch(`${BACKEND}/operator/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, parent_id: parentId }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
  await _railProjectsFill();
  if (data && data.id) _railSelectProject(data.id);
}

const _railNewChatBtn = document.getElementById('rail-new-chat');
if (_railNewChatBtn) _railNewChatBtn.addEventListener('click', _opNewChat);
const _railSearch = document.getElementById('rail-search');
if (_railSearch) _railSearch.addEventListener('input', _railRenderThreads);
// Operations search keyboard shortcut.
if (_railSearch) {
  document.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      _railSearch.focus();
      _railSearch.select();
    }
  });
  _railSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      _railSearch.value = '';
      _railRenderThreads();
      _railSearch.blur();
    }
  });
}

const _railSettingsBtn = document.getElementById('rail-settings-btn');
if (_railSettingsBtn) _railSettingsBtn.addEventListener('click', openSettings);
document.getElementById('topbar-settings-btn')?.addEventListener('click', openSettings);
// v7.6: the Operations nav item closes whatever view is up (the unsaved-
// settings guard still applies) and shows the list from its top — where
// what needs attention is.
const _railOperationsBtn = document.getElementById('rail-operations-btn');
if (_railOperationsBtn) {
  _railOperationsBtn.addEventListener('click', () => {
    if (!_showWorkspaceView(null)) return;
    const list = document.getElementById('rail-threads');
    if (list) list.scrollTop = 0;
  });
}

/* ============================================================ */
/*            MORNING BRIEF VIEW (v6.0 Phase 2, read-only)       */
/* ============================================================ */
// Same full-page-view pattern as Settings: swaps with .operator-main in
// the grid cell, Escape/back returns to chat. Purely a READ of
// GET /morning-brief — this view never posts anything.

function _briefEsc(s) {
  const div = document.createElement('div');
  div.textContent = String(s == null ? '' : s);
  return div.innerHTML;
}

function _briefDealRows(items) {
  return items.map((d) => `
    <div class="brief-item">
      <span class="brief-item-main">${d.overdue ? '<span class="brief-overdue">OVERDUE</span> ' : ''}${_briefEsc(d.contact)} — ${_briefEsc(d.title || 'untitled')}</span>
      <span class="brief-item-meta">${_briefEsc(d.next_action || '')}${d.next_action_date ? ' · due ' + _briefEsc(d.next_action_date) : ''}${d.last_touch ? ' · last touch ' + _briefEsc(String(d.last_touch).slice(0, 10)) : ' · never touched'}</span>
    </div>`).join('');
}

function _briefSection(title, section, rowFn, extra = '') {
  const body = section.unavailable
    ? `<p class="brief-note brief-unavailable">${_briefEsc(section.note)}</p>`
    : (section.empty
        ? `<p class="brief-note">${_briefEsc(section.note)}</p>`
        : rowFn(section.items));
  return `<section class="brief-section"><h3>${_briefEsc(title)}</h3>${body}${extra}</section>`;
}

// v7.8: bulk mail (no-reply, marketing, mailing lists) is never a reply
// owed — counted under the replies, listed on request.
function _briefAlsoInInbox(section) {
  const also = section && section.also_in_inbox;
  if (!also || !also.count) return '';
  const rows = (also.items || []).map((m) => `
        <div class="brief-item">
          <span class="brief-item-main">${_briefEsc(m.subject)}</span>
          <span class="brief-item-meta">${_briefEsc(m.last_from)}${m.bulk ? ` · ${_briefEsc(m.bulk)}` : ''}</span>
        </div>`).join('');
  return `<details class="brief-also"><summary>Also in the inbox · ${Number(also.count)}</summary>${rows}</details>`;
}

async function loadMorningBrief() {
  const body = document.getElementById('brief-body');
  const dateEl = document.getElementById('brief-date');
  if (!body) return;
  body.innerHTML = '<p class="brief-loading">Loading…</p>';
  try {
    const res = await fetch(`${BACKEND}/morning-brief`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const brief = await res.json();
    const s = brief.sections;
    if (dateEl) dateEl.textContent = brief.generated_for || '';
    body.innerHTML = [
      _briefSection('Obligations due', s.obligations_due || { items: [], empty: true, unavailable: false, note: 'No obligations are due.' }, (items) => items.map((d) => `
        <div class="brief-item">
          <span class="brief-item-main"><span class="obligation-due ${d.status === 'overdue' ? 'is-overdue' : ''}">${d.status === 'overdue' ? `OVERDUE ${d.days_overdue}d` : 'DUE TODAY'}</span> ${_briefEsc(d.name)}</span>
          <span class="brief-item-meta">Due ${_briefEsc(d.due_date)}${d.missed_periods ? ` · ${d.missed_periods} earlier occurrence(s) missed` : ''} · start it from the Obligations view</span>
        </div>`).join('')),
      _briefSection('Today’s calendar', s.today_events, (items) => items.map((e) => `
        <div class="brief-item">
          <span class="brief-item-main">${_briefEsc(e.summary)}</span>
          <span class="brief-item-meta">${e.all_day ? 'All day' : _briefEsc(String(e.start || '').replace('T', ' ').slice(0, 16))}${e.location ? ' · ' + _briefEsc(e.location) : ''}</span>
        </div>`).join('')),
      _briefSection('Needs your reply', s.needs_reply, (items) => items.map((m) => `
        <div class="brief-item">
          <span class="brief-item-main">${(m.contact && m.contact.in_pipeline) ? '<span class="brief-pipeline">PIPELINE</span> ' : ''}${_briefEsc(m.subject)}</span>
          <span class="brief-item-meta">${_briefEsc(m.contact ? `${m.contact.name} <${m.last_from}>` : m.last_from)}${m.days_quiet != null ? ` · ${m.days_quiet}d ago` : ''}</span>
        </div>`).join(''), _briefAlsoInInbox(s.needs_reply)),
      _briefSection('Due today', s.due_today, _briefDealRows),
      _briefSection('Due this week', s.due_this_week, _briefDealRows),
      _briefSection('Gone quiet (no touch in 7+ days)', s.stale_deals, _briefDealRows),
      _briefSection('Unpaid invoices', s.unpaid_invoices, (items) => items.map((i) => `
        <div class="brief-item">
          <span class="brief-item-main">${_briefEsc(i.customer)} — $${Number(i.balance || 0).toFixed(2)} of $${Number(i.total || 0).toFixed(2)}</span>
          <span class="brief-item-meta">Invoice ${_briefEsc(i.doc_number || i.id)} · ${_briefEsc(i.date || '')}${i.email_status === 'NotSet' ? ' · unsent' : ''}</span>
        </div>`).join('')),
      _briefSection('Awaiting your approval', s.awaiting_approval, (items) => items.map((p) => `
        <div class="brief-item">
          <span class="brief-item-main">${_briefEsc(p.question || p.command)}</span>
          <span class="brief-item-meta">From: ${_briefEsc(p.command)} · staged ${_briefEsc(p.started_at)}</span>
        </div>`).join('')),
      // v6.9.8: findings are what Ridian NOTICED, not what the operator
      // committed to — every row carries the NOTICED chip to say so.
      _briefSection('Ridian noticed', s.ridian_noticed || { items: [], empty: true, unavailable: false, note: 'Not evaluated by this backend version.' }, (items) => items.map((f) => `
        <div class="brief-item">
          <span class="brief-item-main"><span class="brief-pipeline">NOTICED</span> ${_briefEsc(f.title)}</span>
          <span class="brief-item-meta">${_briefEsc(f.detail || '')}</span>
        </div>`).join('')),
    ].join('');
  } catch (err) {
    body.innerHTML = `<p class="brief-note brief-unavailable">Could not load the brief: ${_briefEsc(err && err.message ? err.message : err)}</p>`;
  }
}

function openMorningBrief() {
  if (!document.getElementById('brief-view')) return;
  if (!_showWorkspaceView('brief-view')) return;
  const scroll = document.getElementById('brief-scroll');
  if (scroll) scroll.scrollTop = 0;
  loadMorningBrief();
}

function closeMorningBrief() {
  if (!_showWorkspaceView(null)) return;
}

const _railBriefBtn = document.getElementById('rail-brief-btn');
if (_railBriefBtn) _railBriefBtn.addEventListener('click', openMorningBrief);
const _briefCloseBtn = document.getElementById('brief-close-btn');
if (_briefCloseBtn) _briefCloseBtn.addEventListener('click', closeMorningBrief);

/* ============================================================ */
/*            APPROVAL INBOX VIEW (v6.0 Phase 3)                 */
/* ============================================================ */
// Approving here posts the STAGED option value to /approvals/answer —
// the backend runs it through the same signed gate path as an in-thread
// answer, so a tampered payload refuses server-side.

async function loadApprovals() {
  const body = document.getElementById('approvals-body');
  if (!body) return;
  body.innerHTML = '<p class="brief-loading">Loading…</p>';
  let data;
  try {
    const res = await fetch(`${BACKEND}/approvals`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    body.innerHTML = `<p class="brief-note brief-unavailable">Could not load approvals: ${_briefEsc(err && err.message ? err.message : err)}</p>`;
    return;
  }
  _updateApprovalsBadge(data.count);
  // v7.5: questions Owner Workspace job runs are parked on. They are not
  // gate approvals (nothing is staged), so they are answered in the run.
  const questions = await _fetchWaitingQuestions();
  _updateWaitingBadge(questions.length);
  const waitingHtml = questions.length ? `
    <section class="approvals-section" aria-labelledby="approvals-waiting-title">
      <h3 id="approvals-waiting-title" class="approvals-section-title">Waiting for your answer</h3>
      ${questions.map((q) => `
      <div class="brief-item approval-item approval-question" data-operation-id="${_briefEsc(q.operation_id)}">
        <span class="brief-item-main">${_briefEsc(q.question || 'Ridian asked a question.')}</span>
        <span class="brief-item-meta">From Owner Workspace: ${_briefEsc(q.command)}${q.parked_at ? ` · asked ${_briefEsc(q.parked_at)}` : ''}</span>
        <span class="approval-actions">
          <button type="button" class="btn btn-compact approval-open-run-btn" data-folder="${_briefEsc(q.artifact_folder)}" data-command="${_briefEsc(q.command)}" data-op-id="${_briefEsc(q.operation_id)}">Open the run</button>
        </span>
      </div>`).join('')}
    </section>` : '';
  if (!data.approvals.length) {
    body.innerHTML = waitingHtml || '<p class="brief-note">Nothing is awaiting your approval.</p>';
    _wireOpenRunButtons(body);
    return;
  }
  body.innerHTML = waitingHtml + (waitingHtml ? '<section class="approvals-section"><h3 class="approvals-section-title">Awaiting approval</h3>' : '') + data.approvals.map((a) => `
    <div class="brief-item approval-item" data-approval-id="${_briefEsc(a.id)}">
      <span class="brief-item-main">${a.stale ? '<span class="approval-stale">STALE 7+ DAYS</span> ' : ''}${_briefEsc(a.question || a.tool)}</span>
      <span class="brief-item-meta">From: ${_briefEsc(a.command || a.operation_id)} · staged ${_briefEsc(a.staged_at)}</span>
      <span class="approval-actions">
        ${(a.options || []).map((o) => `<button type="button" class="btn btn-compact approval-answer-btn" data-value="${_briefEsc(o.value)}">${_briefEsc(o.label)}</button>`).join(' ')}
      </span>
      <span class="approval-status" role="status" aria-live="polite"></span>
    </div>`).join('') + (waitingHtml ? '</section>' : '');
  body.querySelectorAll('.approval-answer-btn').forEach((btn) => {
    btn.addEventListener('click', () => _answerApproval(btn));
  });
  _wireOpenRunButtons(body);
}

function _wireOpenRunButtons(body) {
  body.querySelectorAll('.approval-open-run-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const folder = btn.getAttribute('data-folder');
      if (folder) loadOperatorRun({ artifact_folder: folder, name: btn.getAttribute('data-command') || '', id: btn.getAttribute('data-op-id') || '' });
    });
  });
}

async function _fetchWaitingQuestions() {
  try {
    const res = await fetch(`${BACKEND}/approvals/questions`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.questions) ? data.questions : [];
  } catch (_err) { return []; }
}

function _updateWaitingBadge(count) {
  const badge = document.getElementById('rail-waiting-count');
  if (!badge) return;
  badge.textContent = String(count || 0);
  badge.classList.toggle('hidden', !count);
  badge.title = count === 1 ? 'An Owner Workspace command is waiting for your answer'
    : `${count} Owner Workspace commands are waiting for your answer`;
}

async function _answerApproval(btn) {
  const item = btn.closest('.approval-item');
  const statusEl = item.querySelector('.approval-status');
  item.querySelectorAll('.approval-answer-btn').forEach((b) => { b.disabled = true; });
  statusEl.textContent = 'Working…';
  try {
    const res = await fetch(`${BACKEND}/approvals/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.getAttribute('data-approval-id'), value: btn.getAttribute('data-value') }),
    });
    const out = await res.json();
    if (out.error) {
      statusEl.textContent = out.error;
      item.querySelectorAll('.approval-answer-btn').forEach((b) => { b.disabled = false; });
      return;
    }
    statusEl.textContent = out.approved ? 'Approved — executed.' : 'Cancelled.';
    setTimeout(loadApprovals, 900);
  } catch (err) {
    statusEl.textContent = `Failed: ${err && err.message ? err.message : err}`;
    item.querySelectorAll('.approval-answer-btn').forEach((b) => { b.disabled = false; });
  }
}

function _updateApprovalsBadge(count) {
  const badge = document.getElementById('rail-approvals-count');
  if (!badge) return;
  badge.textContent = String(count || 0);
  badge.classList.toggle('hidden', !count);
}

async function refreshApprovalsBadge() {
  try {
    const res = await fetch(`${BACKEND}/approvals`);
    if (res.ok) _updateApprovalsBadge((await res.json()).count);
  } catch (_err) { /* badge only — never intrusive */ }
  _updateWaitingBadge((await _fetchWaitingQuestions()).length);
}

function openApprovals() {
  if (!document.getElementById('approvals-view')) return;
  if (!_showWorkspaceView('approvals-view')) return;
  loadApprovals();
}

function closeApprovals() {
  if (!_showWorkspaceView(null)) return;
}

/* ============================================================ */
/*            AUDIT LOG VIEW (v6.0 Phase 8, read-only)           */
/* ============================================================ */
// Every gated action: what was staged, approved or declined, when, what it
// cost, what it created. Filterable, exportable. This view only ever GETs.

function _auditQuery() {
  const p = new URLSearchParams();
  const from = document.getElementById('audit-from');
  const to = document.getElementById('audit-to');
  const type = document.getElementById('audit-type');
  const outcome = document.getElementById('audit-outcome');
  if (from && from.value) p.set('date_from', from.value);
  if (to && to.value) p.set('date_to', to.value);
  if (type && type.value) p.set('type', type.value);
  if (outcome && outcome.value) p.set('outcome', outcome.value);
  return p.toString();
}

async function loadAuditLog() {
  const body = document.getElementById('audit-body');
  const summary = document.getElementById('audit-summary');
  if (!body) return;
  body.innerHTML = '<p class="brief-loading">Loading…</p>';
  try {
    const res = await fetch(`${BACKEND}/audit?${_auditQuery()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (summary) {
      const parts = Object.entries(data.by_outcome || {})
        .map(([k, v]) => `${v} ${k}`).join(' · ');
      summary.textContent = `${data.count} action(s)${parts ? ' — ' + parts : ''} · $${Number(data.total_cost_usd || 0).toFixed(2)}`;
    }
    if (!data.entries.length) {
      body.innerHTML = '<p class="brief-note">No gated actions match these filters.</p>';
      return;
    }
    body.innerHTML = data.entries.map((e) => `
      <div class="brief-item audit-item">
        <span class="brief-item-main">
          <span class="audit-outcome audit-${_briefEsc(e.outcome)}">${_briefEsc(e.outcome.toUpperCase())}</span>
          <span class="audit-type">${_briefEsc(e.type)}</span>
          ${_briefEsc(e.question || e.action || '(no preview recorded)')}
        </span>
        <span class="brief-item-meta">
          ${_briefEsc(e.command || e.operation_id)}
          · staged ${_briefEsc(e.staged_at || 'unknown')}${e.answered_at ? ' · answered ' + _briefEsc(e.answered_at) : ''}
          · $${Number(e.cost_usd || 0).toFixed(2)}${e.created ? ' · created ' + _briefEsc(e.created) : ''}
          ${e.outcome_source === 'inferred' ? '<span class="audit-inferred">outcome inferred, not recorded</span>' : ''}
        </span>
      </div>`).join('');
  } catch (err) {
    body.innerHTML = `<p class="brief-note brief-unavailable">Could not load the audit log: ${_briefEsc(err && err.message ? err.message : err)}</p>`;
  }
}

function openAuditLog() {
  if (!document.getElementById('audit-view')) return;
  if (!_showWorkspaceView('audit-view')) return;
  loadAuditLog();
}

function closeAuditLog() {
  if (!_showWorkspaceView(null)) return;
}

['audit-from', 'audit-to', 'audit-type', 'audit-outcome'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', loadAuditLog);
});
const _auditExportBtn = document.getElementById('audit-export-btn');
if (_auditExportBtn) {
  _auditExportBtn.addEventListener('click', async () => {
    const status = document.getElementById('audit-summary');
    try {
      const res = await fetch(`${BACKEND}/audit/export.csv?${_auditQuery()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'audit_log.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      if (status) status.textContent = `Export failed: ${err && err.message ? err.message : err}`;
    }
  });
}
/* ============================================================ */
/*        OBLIGATIONS VIEW (v6.8) — computed, never timed        */
/* ============================================================ */

function _obCadenceText(c) {
  if (!c) return '';
  if (c.kind === 'monthly_first_business_day') return 'Monthly — first business day';
  if (c.kind === 'monthly_day') return `Monthly — day ${c.day}`;
  if (c.kind === 'weekly') {
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return `Weekly — ${names[c.weekday] || c.weekday}`;
  }
  if (c.kind === 'once') return `Once — ${c.date}`;
  return c.kind;
}

async function _obAction(id, verb) {
  await fetch(`${BACKEND}/obligations/${encodeURIComponent(id)}/${verb}`, { method: 'POST' });
  loadObligations();
  refreshObligationsDue();
}

async function loadObligations() {
  const body = document.getElementById('obligations-body');
  if (!body) return;
  body.innerHTML = '<p class="brief-loading">Loading…</p>';
  try {
    const res = await fetch(`${BACKEND}/obligations`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.obligations.length) {
      body.innerHTML = '<p class="brief-note">No obligations yet — add one above.</p>';
      return;
    }
    body.innerHTML = data.obligations.map((ob) => {
      const due = ob.due;
      const badge = due
        ? `<span class="obligation-due ${due.status === 'overdue' ? 'is-overdue' : ''}">${due.status === 'overdue' ? `OVERDUE ${due.days_overdue}d (since ${due.due_date})` : 'DUE TODAY'}${due.missed_periods ? ` · ${due.missed_periods} earlier missed` : ''}</span>`
        : `<span class="obligation-next">next: ${ob.next_due || '—'}</span>`;
      return `
      <div class="brief-item obligation-item" data-ob-id="${_briefEsc(ob.id)}">
        <span class="brief-item-main">${_briefEsc(ob.name)} ${badge}</span>
        <span class="brief-item-meta">${_briefEsc(_obCadenceText(ob.cadence))} · last completed ${_briefEsc((ob.last_completed_iso || 'never').slice(0, 10))}</span>
        <span class="brief-item-meta">Task: ${_briefEsc(ob.task)}</span>
        <span class="approval-actions">
          ${due ? `<button type="button" class="btn btn-compact ob-start">Start task</button>
          <button type="button" class="btn btn-ghost btn-compact ob-complete">Mark complete</button>
          <button type="button" class="btn btn-ghost btn-compact ob-dismiss">Dismiss this one</button>` : ''}
          <button type="button" class="btn btn-ghost btn-compact ob-edit">Edit</button>
          <button type="button" class="btn btn-ghost btn-compact ob-delete">Delete</button>
        </span>
      </div>`;
    }).join('');
    body.querySelectorAll('.obligation-item').forEach((row) => {
      const id = row.getAttribute('data-ob-id');
      const ob = data.obligations.find((o) => o.id === id);
      const wire = (cls, fn) => { const b = row.querySelector(cls); if (b) b.addEventListener('click', fn); };
      wire('.ob-start', () => _obStartTask(ob));
      wire('.ob-complete', () => _obAction(id, 'complete'));
      wire('.ob-dismiss', () => _obAction(id, 'dismiss'));
      wire('.ob-edit', () => _obEditRow(row, ob));
      wire('.ob-delete', () => { if (window.confirm(`Delete obligation "${ob.name}"?`)) _obAction(id, 'delete'); });
    });
  } catch (err) {
    body.innerHTML = `<p class="brief-note brief-unavailable">Could not load obligations: ${_briefEsc(err && err.message ? err.message : err)}</p>`;
  }
}

function _obStartTask(ob) {
  // Surfacing only: starting the task runs it as a normal command through
  // EVERY existing gate — customer provenance, catalog id selection,
  // quantity, approval. Nothing is staged by the obligation itself.
  // v7.8: it always starts a NEW run, or does nothing — the task text never
  // sits in the composer afterwards: not when a run is already going (the
  // composer is left alone), not as the answer to a pending question
  // (answer mode is disarmed first), not behind a refused view change.
  if (!_showWorkspaceView(null)) return;
  if (!OPERATOR.command) return;
  if (operatorState.running) {
    _opSetStatus('Ridian is still working — start the task when this run finishes.', 'err');
    return;
  }
  _opSetAnswerMode(null);
  operatorState.pendingDecisionText = null;
  OPERATOR.command.value = ob.task;
  _opSubmit(new Event('submit'));
}

// The cadence fields shared by the add form and the edit form.
function _obSyncCadenceFields(els) {
  const k = els['ob-kind'].value;
  els['ob-day'].hidden = k !== 'monthly_day';
  els['ob-weekday'].hidden = k !== 'weekly';
  els['ob-date'].hidden = k !== 'once';
}

function _obCadenceFrom(els) {
  const kind = els['ob-kind'].value;
  const cadence = { kind };
  if (kind === 'monthly_day') cadence.day = parseInt(els['ob-day'].value, 10);
  if (kind === 'weekly') cadence.weekday = parseInt(els['ob-weekday'].value, 10);
  if (kind === 'once') cadence.date = els['ob-date'].value;
  return cadence;
}

// v7.8: edit an obligation in place — name, task text, cadence — beside
// Delete. Saved through POST /obligations/{id}/update (validated on the
// server, PC only). The fields are filled by value, never as markup.
function _obEditRow(row, ob) {
  const c = ob.cadence || {};
  const form = document.createElement('form');
  form.className = 'obligation-add obligation-edit';
  form.setAttribute('autocomplete', 'off');
  form.innerHTML = `
    <input name="ob-name" type="text" class="settings-input" required aria-label="Name" />
    <textarea name="ob-task" class="settings-input" rows="2" required aria-label="Task to start"></textarea>
    <div class="obligation-add-row">
      <select name="ob-kind" class="settings-input settings-input-compact" aria-label="Cadence">
        <option value="monthly_first_business_day">Monthly — first business day</option>
        <option value="monthly_day">Monthly — day N</option>
        <option value="weekly">Weekly</option>
        <option value="once">One time</option>
      </select>
      <input name="ob-day" type="number" min="1" max="31" class="settings-input settings-input-compact" placeholder="Day (1-31)" />
      <select name="ob-weekday" class="settings-input settings-input-compact">
        <option value="0">Monday</option><option value="1">Tuesday</option>
        <option value="2">Wednesday</option><option value="3">Thursday</option>
        <option value="4">Friday</option><option value="5">Saturday</option>
        <option value="6">Sunday</option>
      </select>
      <input name="ob-date" type="date" class="settings-input settings-input-compact" />
      <button type="submit" class="btn btn-primary btn-compact ob-save">Save</button>
      <button type="button" class="btn btn-ghost btn-compact ob-cancel">Cancel</button>
    </div>
    <span class="ob-edit-status" role="status" aria-live="polite"></span>`;
  const els = form.elements;
  els['ob-name'].value = ob.name || '';
  els['ob-task'].value = ob.task || '';
  els['ob-kind'].value = c.kind || 'monthly_first_business_day';
  if (c.day != null) els['ob-day'].value = String(c.day);
  if (c.weekday != null) els['ob-weekday'].value = String(c.weekday);
  if (c.date) els['ob-date'].value = String(c.date);
  els['ob-kind'].addEventListener('change', () => _obSyncCadenceFields(els));
  _obSyncCadenceFields(els);
  form.querySelector('.ob-cancel').addEventListener('click', () => loadObligations());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const status = form.querySelector('.ob-edit-status');
    try {
      const res = await fetch(`${BACKEND}/obligations/${encodeURIComponent(ob.id)}/update`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: els['ob-name'].value.trim(), task: els['ob-task'].value.trim(),
                               cadence: _obCadenceFrom(els) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
      loadObligations();
      refreshObligationsDue();
    } catch (err) {
      status.className = 'ob-edit-status is-err';
      status.textContent = `✗ ${err && err.message ? err.message : err}`;
    }
  });
  row.replaceChildren(form);
  els['ob-name'].focus();
}

const _obligationAddForm = document.getElementById('obligation-add-form');
if (_obligationAddForm) {
  const kindSel = _obligationAddForm.elements['ob-kind'];
  const sync = () => _obSyncCadenceFields(_obligationAddForm.elements);
  kindSel.addEventListener('change', sync);
  sync();
  _obligationAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const els2 = _obligationAddForm.elements;
    const cadence = _obCadenceFrom(els2);
    const status = document.getElementById('obligation-add-status');
    try {
      const res = await fetch(`${BACKEND}/obligations`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: els2['ob-name'].value.trim(),
                               task: els2['ob-task'].value.trim(), cadence }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data && data.detail) || `HTTP ${res.status}`);
      _obligationAddForm.reset(); sync();
      if (status) { status.className = 'is-ok'; status.textContent = '✓ Added.'; }
      loadObligations();
      refreshObligationsDue();
    } catch (err) {
      if (status) { status.className = 'is-err'; status.textContent = `✗ ${err && err.message ? err.message : err}`; }
    }
  });
}

/* Persistent due banner + rail badge — refreshed on boot and with the
   badge poll; due state is COMPUTED server-side each call, never timed. */
async function refreshObligationsDue() {
  try {
    const res = await fetch(`${BACKEND}/obligations`);
    if (!res.ok) return;
    const due = (await res.json()).due || [];
    const badge = document.getElementById('rail-obligations-count');
    if (badge) {
      badge.textContent = String(due.length);
      badge.classList.toggle('hidden', !due.length);
    }
    const strip = document.getElementById('operator-obligations-strip');
    if (strip) {
      if (!due.length) { strip.classList.add('hidden'); strip.innerHTML = ''; return; }
      strip.classList.remove('hidden');
      strip.innerHTML = due.map((d) => `
        <span class="obligation-banner-row" data-ob-id="${_briefEsc(d.id)}">
          <span class="obligation-due ${d.status === 'overdue' ? 'is-overdue' : ''}">${d.status === 'overdue' ? `OVERDUE ${d.days_overdue}d` : 'DUE TODAY'}</span>
          ${_briefEsc(d.name)}
          <button type="button" class="btn btn-compact ob-banner-start">Start task</button>
          <button type="button" class="btn btn-ghost btn-compact ob-banner-open">Open</button>
        </span>`).join('');
      strip.querySelectorAll('.obligation-banner-row').forEach((row) => {
        const d = due.find((x) => x.id === row.getAttribute('data-ob-id'));
        const s = row.querySelector('.ob-banner-start');
        if (s) s.addEventListener('click', () => _obStartTask(d));
        const o = row.querySelector('.ob-banner-open');
        if (o) o.addEventListener('click', openObligations);
      });
    }
  } catch (_e) { /* backend not up — banner stays as-is */ }
}

function openObligations() {
  if (!document.getElementById('obligations-view')) return;
  if (!_showWorkspaceView('obligations-view')) return;
  loadObligations();
}

function closeObligations() {
  if (!_showWorkspaceView(null)) return;
}

const _railObligationsBtn = document.getElementById('rail-obligations-btn');
if (_railObligationsBtn) _railObligationsBtn.addEventListener('click', openObligations);
const _obligationsCloseBtn = document.getElementById('obligations-close-btn');
if (_obligationsCloseBtn) _obligationsCloseBtn.addEventListener('click', closeObligations);
refreshObligationsDue();
setInterval(refreshObligationsDue, 60000);

const _railAuditBtn = document.getElementById('rail-audit-btn');
if (_railAuditBtn) _railAuditBtn.addEventListener('click', openAuditLog);
const _auditCloseBtn = document.getElementById('audit-close-btn');
if (_auditCloseBtn) _auditCloseBtn.addEventListener('click', closeAuditLog);

const _railApprovalsBtn = document.getElementById('rail-approvals-btn');
if (_railApprovalsBtn) _railApprovalsBtn.addEventListener('click', openApprovals);
const _approvalsCloseBtn = document.getElementById('approvals-close-btn');
if (_approvalsCloseBtn) _approvalsCloseBtn.addEventListener('click', closeApprovals);
refreshApprovalsBadge();
setInterval(refreshApprovalsBadge, 60000);

// New-project: the + reveals an inline name input (window.prompt doesn't
// exist in Electron); Enter creates, Escape/blur cancels.
const _railNewProjectBtn = document.getElementById('rail-new-project');
const _railProjectName = document.getElementById('rail-project-name');
if (_railNewProjectBtn && _railProjectName) {
  _railNewProjectBtn.addEventListener('click', () => {
    _railProjectName.classList.toggle('hidden');
    if (!_railProjectName.classList.contains('hidden')) _railProjectName.focus();
  });
  _railProjectName.addEventListener('keydown', async (e) => {
    if (e.key === 'Escape') {
      _railProjectName.value = '';
      _railProjectName.classList.add('hidden');
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const name = _railProjectName.value.trim();
    if (!name) return;
    try {
      await _railCreateProject(name);
      _railProjectName.value = '';
      _railProjectName.classList.add('hidden');
    } catch (err) {
      _opSetStatus(`Couldn't create project: ${err && err.message ? err.message : err}`, 'err');
    }
  });
  _railProjectName.addEventListener('blur', () => {
    if (!_railProjectName.value.trim()) _railProjectName.classList.add('hidden');
  });
}
const _projectChipClear = document.getElementById('operator-project-chip-clear');
if (_projectChipClear) _projectChipClear.addEventListener('click', () => _railSelectProject(''));

_railThreadsFill().then(() => _railProjectsFill());

/* ----- 3. Command-history (↑/↓) in the command box ----- */

const _CMD_HISTORY_KEY = 'ridian.cmdHistory';
const _CMD_HISTORY_MAX = 30;
let _cmdHistoryIdx = -1;  // -1 = at the live (empty) edit
let _cmdHistoryDraft = '';

function _loadCmdHistory() {
  try {
    const raw = window.localStorage.getItem(_CMD_HISTORY_KEY) || '[]';
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch (_) { return []; }
}
function _pushCmdHistory(cmd) {
  const c = (cmd || '').trim();
  if (!c) return;
  const hist = _loadCmdHistory().filter((x) => x !== c);
  hist.unshift(c);
  try { window.localStorage.setItem(_CMD_HISTORY_KEY, JSON.stringify(hist.slice(0, _CMD_HISTORY_MAX))); }
  catch (_) {}
}
function _walkCmdHistory(dir) {
  if (!OPERATOR.command) return;
  const hist = _loadCmdHistory();
  if (!hist.length) return;
  if (_cmdHistoryIdx === -1) _cmdHistoryDraft = OPERATOR.command.value;
  _cmdHistoryIdx = Math.max(-1, Math.min(hist.length - 1, _cmdHistoryIdx + dir));
  OPERATOR.command.value = _cmdHistoryIdx === -1 ? _cmdHistoryDraft : hist[_cmdHistoryIdx];
  // Move caret to end so the next ↑ keeps walking (rather than triggering line-up).
  const len = OPERATOR.command.value.length;
  try { OPERATOR.command.setSelectionRange(len, len); } catch (_) {}
  _opUpdateSendEnabled();
}

if (OPERATOR.command) {
  OPERATOR.command.addEventListener('keydown', (e) => {
    if (sovereignUI?.active) return;
    // Only walk history when caret is on the first/last line and there's no
    // selection — otherwise arrow keys do their normal text-navigation thing.
    if (e.key === 'ArrowUp' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const ta = OPERATOR.command;
      const beforeCaret = ta.value.slice(0, ta.selectionStart);
      if (!beforeCaret.includes('\n')) {  // on the first line
        e.preventDefault();
        _walkCmdHistory(+1);
      }
    } else if (e.key === 'ArrowDown' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const ta = OPERATOR.command;
      const afterCaret = ta.value.slice(ta.selectionEnd);
      if (!afterCaret.includes('\n')) {  // on the last line
        e.preventDefault();
        _walkCmdHistory(-1);
      }
    } else if (e.key === 'Escape') {
      // Bail out of history walk; restore the in-flight draft.
      if (_cmdHistoryIdx !== -1) {
        _cmdHistoryIdx = -1;
        OPERATOR.command.value = _cmdHistoryDraft;
        _opUpdateSendEnabled();
      }
    }
  });
}

// When a command is actually submitted, push it onto the history.
if (OPERATOR.form) {
  OPERATOR.form.addEventListener('submit', () => {
    if (sovereignUI?.active) return;
    if (OPERATOR.command) _pushCmdHistory(OPERATOR.command.value);
    _cmdHistoryIdx = -1;
    _cmdHistoryDraft = '';
  });
}

/* ----- Top-bar Settings + History wiring ----- */
// Reuse the existing settings modal opener (sidebar Settings button calls it
// too); the single-pane top-bar gear is a parallel trigger.
const _topbarSettingsBtn = document.getElementById('topbar-settings-btn');
if (_topbarSettingsBtn) _topbarSettingsBtn.addEventListener('click', openSettings);

// v2.6: the ☰ panel is now the app menu. "Legacy workflows" lives here — the
// inline <details> on the welcome view is hidden until summoned.
const _menuLegacyBtn = document.getElementById('menu-legacy-btn');
if (_menuLegacyBtn) {
  _menuLegacyBtn.addEventListener('click', () => {
    _historyClose();
    const details = document.getElementById('operator-templates');
    if (!details) return;
    details.classList.add('is-summoned');
    details.open = true;
    details.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
const _menuSettingsBtn = document.getElementById('menu-settings-btn');
if (_menuSettingsBtn) {
  _menuSettingsBtn.addEventListener('click', () => {
    _historyClose();
    openSettings();
  });
}

// Refresh the context strip after each operation completes so "Last run"
// reflects the freshest data without requiring a full view-switch.
(function _hookContextStripRefresh() {
  // The SSE handler dispatches 'complete' events through _opHandleEvent.
  // We don't want to wrap it (too invasive); instead poll the strip when
  // operatorState.finalRecord transitions from null → something. Cheap.
  let lastSeenFinalId = null;
  setInterval(() => {
    const fid = operatorState && operatorState.finalRecord && operatorState.finalRecord.id;
    if (fid && fid !== lastSeenFinalId) {
      lastSeenFinalId = fid;
      // Wait a moment for the operation_log.json on disk + log append to settle.
      setTimeout(() => { loadOperatorContextStrip(); _railThreadsFill(); }, 500);
    }
  }, 1500);
})();


/* ============================================================ */
/*   v7.5: OWNER WORKSPACE JOBS ARE VISIBLE ON THIS PC            */
/* ============================================================ */
// The backend keeps a notice feed (claimed / parked) and the live events of
// the current job run (jobs_service; loopback-only routes). This polls the
// feed, and for each NEW notice (job_notices.js decides; once per notice):
//   - claimed: a Windows notification "Ridian is working on: <command>", the
//     run pinned at the top of the Operations list and scrolled into view,
//     and — when nothing else is going on in the chat pane — the run opened
//     live, replayed through the same event handler as a typed run;
//   - parked: "Ridian needs you: <command>", the Approvals badge (a gate
//     approval) or the "Waiting on you" badge (a question). The phone push
//     is sent by the backend, as for every parked run;
//   - expired (v7.6): "Ridian couldn't continue: <command>" — a parked run
//     that could not be resumed was marked failed; the badges refresh, and
//     if the run is open in the pane it stops waiting for an answer.
// Clicking a notification raises the window and opens the run.

const _JOB_NOTICE_KEY = 'ridian.jobNotices';
let _jobNoticeState = (() => {
  try { return JSON.parse(window.localStorage.getItem(_JOB_NOTICE_KEY) || 'null') || RidianJobNotices.initialState(); }
  catch (_) { return RidianJobNotices.initialState(); }
})();
// var, not let: _railRenderThreads may read these before this point runs.
var _jobsActiveRun = null;   // a just-claimed run with no saved record yet
var _jobsLive = null;        // { opId, after } while the pane follows a job run

function _jobsPinned(op) {
  return !!op && op.source === 'owner-workspace' && (op.status === 'awaiting_input' || op.status === 'running');
}

async function _jobsNoticesTick() {
  let data;
  try {
    const qs = `after=${encodeURIComponent(_jobNoticeState.lastSeq || 0)}&epoch=${encodeURIComponent(_jobNoticeState.epoch || '')}`;
    const res = await fetch(`${BACKEND}/owner-workspace/jobs/notices?${qs}`);
    if (!res.ok) return;
    data = await res.json();
  } catch (_) { return; }
  const { notices, state } = RidianJobNotices.fresh(_jobNoticeState, data);
  _jobNoticeState = state;
  try { window.localStorage.setItem(_JOB_NOTICE_KEY, JSON.stringify(state)); } catch (_) {}
  for (const notice of notices) _jobsHandleNotice(notice);
}

function _jobsHandleNotice(notice) {
  const text = RidianJobNotices.text(notice);
  if (!text) return;
  _jobsNotify(text, notice);
  if (notice.kind === 'claimed') {
    _jobsActiveRun = {
      id: notice.operation_id, command: notice.command || '', status: 'running',
      source: 'owner-workspace', artifact_folder: notice.artifact_folder || '', completed_at: '',
    };
    const idle = _activeWorkspaceView === null && !operatorState.running && !operatorState.answerMode;
    if (idle) _jobsOpenLive(notice);
  } else if (notice.kind === 'resumed') {
    // v7.8: checkpointed when the app closed, continuing now — pinned like a
    // claimed run, and opened from its live state when the pane is idle.
    _jobsActiveRun = {
      id: notice.operation_id, command: notice.command || '', status: 'running',
      source: notice.job_id ? 'owner-workspace' : '', artifact_folder: notice.artifact_folder || '', completed_at: '',
    };
    const idle = _activeWorkspaceView === null && !operatorState.running && !operatorState.answerMode;
    if (idle && notice.artifact_folder) {
      loadOperatorRun({ artifact_folder: notice.artifact_folder, name: notice.command || '', id: notice.operation_id || '' });
    }
  } else {
    _jobsActiveRun = null;
    refreshApprovalsBadge();
  }
  // v7.6: an expired run open in the pane stops waiting for an answer there.
  if (notice.kind === 'expired' && operatorState.active && operatorState.active.id === notice.operation_id) {
    _opSetAnswerMode(null);
    _opSetStatusDot('failed');
    _opRenderExpired({ command: notice.command || '', message: notice.message || '' });
  }
  Promise.resolve(_railThreadsFill()).then(() => _jobsRevealInRail(notice.operation_id));
}

function _jobsNotify(text, notice) {
  _opSetStatus(text, notice.kind === 'claimed' ? 'ok' : 'err');
  try {
    if (typeof Notification === 'undefined') return;
    const show = () => {
      const n = new Notification('Ridian Operator', { body: text, tag: `ridian-job-${notice.kind}-${notice.seq}` });
      n.onclick = () => {
        if (window.ridian && typeof window.ridian.raiseWindow === 'function') window.ridian.raiseWindow();
        _jobsOpenFromNotice(notice);
      };
    };
    if (Notification.permission === 'granted') show();
    else if (Notification.permission === 'default') {
      Notification.requestPermission().then((p) => { if (p === 'granted') show(); });
    }
  } catch (_) { /* the in-app status line already says it */ }
}

function _jobsOpenFromNotice(notice) {
  if (notice.kind === 'claimed' && _jobsActiveRun && _jobsActiveRun.id === notice.operation_id) {
    _jobsOpenLive(notice);
  } else if (notice.artifact_folder) {
    loadOperatorRun({ artifact_folder: notice.artifact_folder, name: notice.command || '', id: notice.operation_id || '' });
  }
}

function _jobsRevealInRail(opId) {
  const list = document.getElementById('rail-threads');
  if (!list || !opId) return;
  const row = [...list.querySelectorAll('.rail-thread')].find((li) => li.getAttribute('data-op-id') === opId);
  if (!row) return;
  if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  row.classList.add('rail-thread-flash');
  setTimeout(() => row.classList.remove('rail-thread-flash'), 4000);
}

// Show a job run live: the pane is reset like a thread click, then the run's
// captured events replay through _opHandleEvent — the same handler a typed
// run's stream uses — so a question arms answer mode exactly as it would.
function _jobsOpenLive(notice) {
  if (!_showWorkspaceView(null)) return;
  setWorkspaceView('welcome');
  _opResetUI();
  _opResetComposer();
  _opSetAnswerMode(null);
  // v7.7: the pane now holds THIS run. Left pointing at the previous job run
  // (2026-09-24: op_5d8e6e5c475d from 14:23), the first live tick took the
  // mismatch for "the window moved on" and stopped following at once. A
  // folder load or watch still in flight must not paint over it either.
  operatorState.active = { id: notice.operation_id || '', command: notice.command || '',
    artifact_folder: notice.artifact_folder || '', intent: '', source: 'owner-workspace' };
  operatorState.finalRecord = null;
  _opLoadSeq += 1;
  _opStopRunWatch();
  if (OPERATOR.active) OPERATOR.active.classList.remove('hidden');
  _opRenderCommandEcho(notice.command || '', 'From Owner Workspace');
  _opSetStatusDot('running');
  _opStartElapsed();
  _jobsLive = { opId: notice.operation_id, after: 0, folder: notice.artifact_folder || '', command: notice.command || '' };
  _jobsLiveTick();
}

async function _jobsLiveTick() {
  const live = _jobsLive;
  if (!live) return;
  // The window moved on (another run opened or started): stop following.
  if (operatorState.active && operatorState.active.id && operatorState.active.id !== live.opId) {
    _jobsLive = null;
    return;
  }
  let data = null;
  try {
    const res = await fetch(`${BACKEND}/owner-workspace/jobs/events?operation_id=${encodeURIComponent(live.opId)}&after=${live.after}`);
    if (res.ok) data = await res.json();
  } catch (_) { /* try again below */ }
  if (_jobsLive !== live) return;
  // v7.7: no events for this run here (not the current job run): watch its
  // live state instead, and load its folder once it parks or ends.
  if (data && data.known === false) {
    _jobsLive = null;
    _opWatchRun({ artifact_folder: live.folder, id: live.opId, name: live.command }, live.opId, _opLoadSeq);
    return;
  }
  if (data) {
    (data.events || []).forEach((evt) => _opHandleEvent(evt));
    live.after = data.next || live.after;
    if (!data.live) {
      _opStopElapsed();
      _jobsLive = null;
      return;
    }
  }
  setTimeout(_jobsLiveTick, 1500);
}

_jobsNoticesTick();
setInterval(_jobsNoticesTick, 3000);
setInterval(refreshApprovalsBadge, 60000);
