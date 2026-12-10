const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { CaseQa } = require('../src/agentic/case-qa');
const { SupportAgentAnalytics } = require('../src/agentic/support-agent-analytics');
const { AgentPartnerAnalytics } = require('../src/agentic/agent-partner-analytics');
const { LlmUsage } = require('../src/agentic/llm-usage');
const { SearchUnifyRestClient } = require('../src/su-rest-client');
const caseQaValidation = require('../src/validations/case-qa-validation');
const supportAgentValidation = require('../src/validations/support-agent-validation');
const agentPartnerValidation = require('../src/validations/agent-partner-validation');
const llmUsageValidation = require('../src/validations/llm-usage-validation');
const { CASE_QA_API, SUPPORT_AGENT_API, AGENT_PARTNER_API, LLM_USAGE_API } = require('../src/utils/su-apis');
const { validate } = require('../src/validations/joi-validator');

const mockAuth = { getAuthHeader: async () => 'test', authType: 'apiKey' };

// --- API URL constants ---

describe('Agentic Analytics su-apis URLs', () => {
  it('should have CASE_QA_API urls under the agentic-analytics gateway prefix', () => {
    assert.equal(CASE_QA_API.FILTERS, '/su-agent-suite/api/v1/agentic-analytics/api/v1/case-qa/overview/filters');
    assert.equal(CASE_QA_API.CASE_DETAIL, '/su-agent-suite/api/v1/agentic-analytics/api/v1/case-qa/overview/<caseId>/detail');
    assert.equal(CASE_QA_API.MY_SCORE_CARD, '/su-agent-suite/api/v1/agentic-analytics/api/v1/human-managers-teams-agents/my-score-card');
  });

  it('should have SUPPORT_AGENT_API urls under the agentic-analytics gateway prefix', () => {
    assert.equal(SUPPORT_AGENT_API.AGENTS, '/su-agent-suite/api/v1/agentic-analytics/api/v1/analytics/support-agent/agents');
    assert.equal(
      SUPPORT_AGENT_API.SESSION_TRANSCRIPT,
      '/su-agent-suite/api/v1/agentic-analytics/api/v1/analytics/support-agent/sessions/<sessionId>/transcript'
    );
    assert.equal(
      SUPPORT_AGENT_API.SENTIMENT_OVERVIEW,
      '/su-agent-suite/api/v1/agentic-analytics/api/v1/analytics/support-agent/sentiment/overview'
    );
    assert.equal(
      SUPPORT_AGENT_API.SENTIMENT_TREND,
      '/su-agent-suite/api/v1/agentic-analytics/api/v1/analytics/support-agent/sentiment/trend'
    );
  });

  it('should have AGENT_PARTNER_API urls under the agentic-analytics gateway prefix', () => {
    assert.equal(AGENT_PARTNER_API.SEARCH_CLIENTS, '/su-agent-suite/api/v1/agentic-analytics/api/v1/agent-partner/search-clients');
    assert.equal(
      AGENT_PARTNER_API.OVERVIEW_AGENT_ENGAGEMENT_EXPORT,
      '/su-agent-suite/api/v1/agentic-analytics/api/v1/agent-partner/overview/agent-engagement/export'
    );
  });

  it('should have LLM_USAGE_API url under the agentic-analytics gateway prefix', () => {
    assert.equal(LLM_USAGE_API.DASHBOARD, '/su-agent-suite/api/v1/agentic-analytics/api/v1/agent-analytics/dashboard');
  });
});

// --- Validation schemas ---

describe('getCaseQaMetricsValidation', () => {
  it('should pass with required filters', () => {
    const result = validate(caseQaValidation.getCaseQaMetricsValidation, {
      filters: { from: '2025-01-01', to: '2025-01-31' },
    });
    assert.ok(result);
  });

  it('should fail without filters', () => {
    assert.throws(() => {
      validate(caseQaValidation.getCaseQaMetricsValidation, {});
    });
  });
});

describe('getCaseQaDetailValidation', () => {
  it('should pass with required caseId/uid/analyticsId', () => {
    const result = validate(caseQaValidation.getCaseQaDetailValidation, {
      caseId: '500xx0000000001',
      uid: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      analyticsId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567891',
    });
    assert.ok(result);
  });

  it('should fail without analyticsId', () => {
    assert.throws(() => {
      validate(caseQaValidation.getCaseQaDetailValidation, {
        caseId: '500xx0000000001',
        uid: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      });
    });
  });
});

describe('getSessionTranscriptValidation', () => {
  it('should pass with sessionId', () => {
    const result = validate(supportAgentValidation.getSessionTranscriptValidation, { sessionId: 'sess-1' });
    assert.ok(result);
  });

  it('should fail without sessionId', () => {
    assert.throws(() => {
      validate(supportAgentValidation.getSessionTranscriptValidation, {});
    });
  });
});

describe('getSentimentValidation', () => {
  it('should accept the shared date/agent params', () => {
    const result = validate(supportAgentValidation.getSentimentValidation, {
      datePreset: 'last30Days', granularity: 'weekly', agentIds: ['a1', 'a2']
    });
    assert.equal(result.error, undefined);
  });

  it('should reject params the sentiment routes do not read', () => {
    assert.throws(() => {
      validate(supportAgentValidation.getSentimentValidation, { page: 1 });
    });
  });
});

describe('getSessionsValidation', () => {
  it('should pass with a valid outcome filter', () => {
    const result = validate(supportAgentValidation.getSessionsValidation, { outcome: 'deflected', page: 1 });
    assert.ok(result);
  });

  it('should fail with an invalid outcome value', () => {
    assert.throws(() => {
      validate(supportAgentValidation.getSessionsValidation, { outcome: 'not-a-real-outcome' });
    });
  });

  it('accepts the Chat Logs filters the service reads: sentiment, overallFeedback, identity fields, export', () => {
    const result = validate(supportAgentValidation.getSessionsValidation, {
      sentiment: 'neutral', overallFeedback: '4,5', conversationId: 'c-1', email: 'a@b.c', user: 'u-1', export: true, page: 2
    });
    assert.ok(result);
    assert.ok(validate(supportAgentValidation.getSessionsValidation, { sentiment: ['neutral', 'negative'], outcome: 'deflected,live_agent' }));
    assert.ok(validate(supportAgentValidation.getSessionsValidation, { overallFeedback: [1, '5'] }));
  });

  it('rejects unknown sentiment values, bad lists and empty strings', () => {
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { sentiment: 'meh' }));
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { sentiment: 'neutral,meh' }));
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { outcome: '' }));
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { search: '' }));
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { sortBy: 'startDate' }));
    assert.throws(() => validate(supportAgentValidation.getSessionsValidation, { overallFeedback: '6' }));
  });
});

describe('2.1.9 schema additions matching agentic-suite-analytics', () => {
  it('llm usage dashboard accepts source', () => {
    const { getLlmUsageDashboardValidation } = require('../src/validations/llm-usage-validation');
    assert.ok(validate(getLlmUsageDashboardValidation, { range: 'last 30 days', source: 'workflow' }));
  });

  it('case QA case details accept userEmail; my score card details accept search', () => {
    assert.ok(validate(caseQaValidation.getCaseQaCaseDetailsValidation, { filters: { from: '2026-01-01', to: '2026-01-31' }, userEmail: 'a@b.co' }));
    assert.ok(validate(caseQaValidation.getMyScoreCardDetailsValidation, { userEmail: 'a@b.co', tenantId: 't', uid: 'u', search: 'case 1' }));
  });

  it('agent partner feedback accepts source, reaction (boolean), searchTerm, categories and agentNames; spike watchlist accepts ahId', () => {
    assert.ok(validate(agentPartnerValidation.feedbackResponseFeedbackValidation, {
      uid: 'u', indexName: 'i', from: '2026-01-01', to: '2026-01-31', source: 'agent-helper', reaction: false, searchTerm: 'login', categories: ['Billing']
    }));
    assert.ok(validate(agentPartnerValidation.feedbackResponseFeedbackDetailsValidation, { uid: 'u', agentNames: ['Priya'], reaction: true }));
    assert.ok(validate(agentPartnerValidation.feedbackExportValidation, { uid: 'u', agentNames: ['Priya'], categories: ['Billing'], delivery: 'download' }));
    assert.ok(validate(agentPartnerValidation.feedbackFeatureTypesValidation, { from: '2026-01-01', to: '2026-01-31', source: 'ai-agent-partner' }));
    assert.ok(validate(agentPartnerValidation.feedbackAgentNamesValidation, { caseId: 'c', from: '2026-01-01', to: '2026-01-31' }));
    assert.ok(validate(agentPartnerValidation.searchClientsValidation, { source: 'agent-helper' }));
    assert.ok(validate(agentPartnerValidation.tagTrendsSpikeWatchlistValidation, { ahId: 'ah-1', from: '2026-01-01', to: '2026-01-31' }));
    assert.throws(() => validate(agentPartnerValidation.feedbackResponseFeedbackValidation, { uid: 'u', reaction: 'up' }));
  });
});

describe('agent-partner-validation per-endpoint schemas', () => {
  it('overviewTileDataValidation should pass with the real controller field set', () => {
    const result = validate(agentPartnerValidation.overviewTileDataValidation, {
      uid: 'uid-1',
      indexName: 'idx-1',
      from: '2025-01-01',
      to: '2025-01-31',
    });
    assert.ok(result);
  });

  it('overviewTileDataValidation should pass with an empty body (uid is optional)', () => {
    const result = validate(agentPartnerValidation.overviewTileDataValidation, {});
    assert.ok(result);
  });

  it('overviewTileDataValidation should reject an unknown field (typo)', () => {
    assert.throws(() => {
      validate(agentPartnerValidation.overviewTileDataValidation, { uidd: 'typo' });
    });
  });

  it('adoptionCaseEscalationValidation should not accept a uid field (controller has no uid for this endpoint)', () => {
    assert.throws(() => {
      validate(agentPartnerValidation.adoptionCaseEscalationValidation, { uid: 'uid-1', filter: 'monthly' });
    });
  });

  it('overviewMttrReportExportValidation should require delivery', () => {
    assert.throws(() => {
      validate(agentPartnerValidation.overviewMttrReportExportValidation, { uid: 'uid-1' });
    });
  });

  it('overviewMttrReportExportValidation should require recipients when delivery is email', () => {
    assert.throws(() => {
      validate(agentPartnerValidation.overviewMttrReportExportValidation, { delivery: 'email' });
    });
  });

  it('overviewMttrReportExportValidation should pass with delivery download and no recipients', () => {
    const result = validate(agentPartnerValidation.overviewMttrReportExportValidation, { delivery: 'download' });
    assert.ok(result);
  });

  it('overviewAgentEngagementExportValidation (loose export fields) should not require delivery', () => {
    const result = validate(agentPartnerValidation.overviewAgentEngagementExportValidation, {});
    assert.ok(result);
  });

  it('tagTrendsSpikeWatchlistValidation should accept agents/products arrays and pagination', () => {
    const result = validate(agentPartnerValidation.tagTrendsSpikeWatchlistValidation, {
      agents: ['agent-1'],
      products: ['product-1'],
      pagination: { enabled: true, page: 1, pageSize: 20 },
    });
    assert.ok(result);
  });

  it('feedbackFeatureTypesValidation should reject any body field (endpoint takes none)', () => {
    assert.throws(() => {
      validate(agentPartnerValidation.feedbackFeatureTypesValidation, { caseId: 'c1' });
    });
  });
});

describe('getCqaInsightsValidation', () => {
  it('should pass with no params', () => {
    const result = validate(caseQaValidation.getCqaInsightsValidation, {});
    assert.ok(result);
  });

  it('should reject an unexpected field (regression - getCqaInsights() now calls validate())', () => {
    assert.throws(() => {
      validate(caseQaValidation.getCqaInsightsValidation, { unexpectedField: 'x' });
    });
  });
});

describe('getLlmUsageDashboardValidation', () => {
  it('should pass with no params', () => {
    const result = validate(llmUsageValidation.getLlmUsageDashboardValidation, {});
    assert.ok(result);
  });

  it('should fail when days exceeds 365', () => {
    assert.throws(() => {
      validate(llmUsageValidation.getLlmUsageDashboardValidation, { days: 400 });
    });
  });
});

// --- Class instantiation & method presence ---

describe('CaseQa class', () => {
  const caseQa = new CaseQa({ instance: 'https://test.searchunify.com', timeout: 5000 }, mockAuth);

  it('should instantiate without errors', () => {
    assert.ok(caseQa);
  });

  it('should have all case-qa/agent-scorecard methods', () => {
    assert.equal(typeof caseQa.getCaseQaFilters, 'function');
    assert.equal(typeof caseQa.getCaseQaMetrics, 'function');
    assert.equal(typeof caseQa.getCaseQaCaseDetails, 'function');
    assert.equal(typeof caseQa.getCaseQaDetail, 'function');
    assert.equal(typeof caseQa.getCqaInsights, 'function');
    assert.equal(typeof caseQa.getAgentScoreCardMetrics, 'function');
    assert.equal(typeof caseQa.getMyScoreCard, 'function');
    assert.equal(typeof caseQa.getMyScoreCardDetails, 'function');
  });
});

describe('SupportAgentAnalytics class', () => {
  const supportAgent = new SupportAgentAnalytics({ instance: 'https://test.searchunify.com', timeout: 5000 }, mockAuth);

  it('should instantiate without errors', () => {
    assert.ok(supportAgent);
  });

  it('should have all support-agent methods', () => {
    assert.equal(typeof supportAgent.getAgents, 'function');
    assert.equal(typeof supportAgent.getKpis, 'function');
    assert.equal(typeof supportAgent.getTrendsVolumeOutcome, 'function');
    assert.equal(typeof supportAgent.getTrendsDuration, 'function');
    assert.equal(typeof supportAgent.getTrendsCsat, 'function');
    assert.equal(typeof supportAgent.getOutcomeDistribution, 'function');
    assert.equal(typeof supportAgent.getSankey, 'function');
    assert.equal(typeof supportAgent.getSessions, 'function');
    assert.equal(typeof supportAgent.getSessionTranscript, 'function');
  });
});

describe('AgentPartnerAnalytics class', () => {
  const agentPartner = new AgentPartnerAnalytics({ instance: 'https://test.searchunify.com', timeout: 5000 }, mockAuth);

  it('should instantiate without errors', () => {
    assert.ok(agentPartner);
  });

  it('should have search-clients/adoption/overview/tag-trends/feedback methods', () => {
    assert.equal(typeof agentPartner.getSearchClients, 'function');
    assert.equal(typeof agentPartner.getAdoptionContentSources, 'function');
    assert.equal(typeof agentPartner.getOverviewTileData, 'function');
    assert.equal(typeof agentPartner.getOverviewAgentEngagement, 'function');
    assert.equal(typeof agentPartner.exportOverviewAgentEngagementReport, 'function');
    assert.equal(typeof agentPartner.getTagTrendsSpikeWatchlist, 'function');
    assert.equal(typeof agentPartner.getAdoptionRaAdoptionReport, 'function');
    assert.equal(typeof agentPartner.getFeedbackReport, 'function');
    assert.equal(typeof agentPartner.exportFeedbackReport, 'function');
  });
});

describe('LlmUsage class', () => {
  const llmUsage = new LlmUsage({ instance: 'https://test.searchunify.com', timeout: 5000 }, mockAuth);

  it('should instantiate without errors', () => {
    assert.ok(llmUsage);
  });

  it('should have getLlmUsageDashboard method', () => {
    assert.equal(typeof llmUsage.getLlmUsageDashboard, 'function');
  });
});

describe('SearchUnifyRestClient exposes Agentic Analytics domains', () => {
  const client = new SearchUnifyRestClient({
    instance: 'https://test.searchunify.com',
    authType: 'apiKey',
    apiKey: 'test-key',
  });

  it('should have a CaseQa() accessor returning a CaseQa instance', () => {
    assert.equal(typeof client.CaseQa, 'function');
    assert.equal(typeof client.CaseQa().getCaseQaFilters, 'function');
  });

  it('should have a SupportAgentAnalytics() accessor returning a SupportAgentAnalytics instance', () => {
    assert.equal(typeof client.SupportAgentAnalytics, 'function');
    assert.equal(typeof client.SupportAgentAnalytics().getAgents, 'function');
  });

  it('should have an AgentPartnerAnalytics() accessor returning an AgentPartnerAnalytics instance', () => {
    assert.equal(typeof client.AgentPartnerAnalytics, 'function');
    assert.equal(typeof client.AgentPartnerAnalytics().getSearchClients, 'function');
  });

  it('should have an LlmUsage() accessor returning an LlmUsage instance', () => {
    assert.equal(typeof client.LlmUsage, 'function');
    assert.equal(typeof client.LlmUsage().getLlmUsageDashboard, 'function');
  });
});
