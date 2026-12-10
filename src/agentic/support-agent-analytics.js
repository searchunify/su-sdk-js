const qs = require('qs');
const { SUPPORT_AGENT_API } = require('../utils/su-apis');
const { HttpRequest, requestMethods } = require('../utils/request-handler');
const { supportAgent } = require('../validations');
const { validate } = require('../validations/joi-validator');
const { Base } = require('../utils/base');

/** Bot/chatbot conversation analytics - Agentic Suite "Support Agent" domain. */
class SupportAgentAnalytics extends Base {
  #authObj;

  constructor(props, authObj) {
    super(props);
    this.#authObj = authObj;
  }

  #get(schema, params, apiPath) {
    const { value } = validate(schema, params || {});
    // list filters (agentIds, outcome, sentiment, overallFeedback) travel comma-separated
    for (const key of Object.keys(value)) {
      if (Array.isArray(value[key])) {
        value[key] = value[key].join(',');
      }
    }
    const queryParams = qs.stringify(value);

    return HttpRequest({
      timeout: this.getApiTimeout(),
      method: requestMethods.get,
      url: `${this.getInstance()}${apiPath}?${queryParams}`
    }, this.#authObj);
  }

  getAgents() {
    return this.#get(supportAgent.getAgentsValidation, {}, SUPPORT_AGENT_API.AGENTS);
  }

  getKpis(params) {
    return this.#get(supportAgent.getKpisValidation, params, SUPPORT_AGENT_API.KPIS);
  }

  getTrendsVolumeOutcome(params) {
    return this.#get(supportAgent.getTrendsValidation, params, SUPPORT_AGENT_API.TRENDS_VOLUME_OUTCOME);
  }

  getTrendsDuration(params) {
    return this.#get(supportAgent.getTrendsValidation, params, SUPPORT_AGENT_API.TRENDS_DURATION);
  }

  getTrendsCsat(params) {
    return this.#get(supportAgent.getTrendsValidation, params, SUPPORT_AGENT_API.TRENDS_CSAT);
  }

  getOutcomeDistribution(params) {
    return this.#get(
      supportAgent.getOutcomeDistributionValidation,
      params,
      SUPPORT_AGENT_API.OUTCOME_DISTRIBUTION
    );
  }

  getSankey(params) {
    return this.#get(supportAgent.getSankeyValidation, params, SUPPORT_AGENT_API.SANKEY);
  }

  /**
   * Sentiment Analysis tab gauge + distribution: 0-100 average score, the band it falls in
   * (null when nothing was analysed) and the positive/neutral/negative split.
   */
  getSentimentOverview(params) {
    return this.#get(
      supportAgent.getSentimentValidation,
      params,
      SUPPORT_AGENT_API.SENTIMENT_OVERVIEW
    );
  }

  /**
   * Positive/neutral/negative per bucket, bucketed like getTrendsVolumeOutcome so the two line up;
   * `trailingBucketIncomplete` flags the newest bucket still being scored.
   */
  getSentimentTrend(params) {
    return this.#get(
      supportAgent.getSentimentValidation,
      params,
      SUPPORT_AGENT_API.SENTIMENT_TREND
    );
  }

  getSessions(params) {
    return this.#get(supportAgent.getSessionsValidation, params, SUPPORT_AGENT_API.SESSIONS);
  }

  getSessionTranscript(params) {
    validate(supportAgent.getSessionTranscriptValidation, params);

    return HttpRequest({
      timeout: this.getApiTimeout(),
      method: requestMethods.get,
      url: `${this.getInstance()}${SUPPORT_AGENT_API.SESSION_TRANSCRIPT.replace('<sessionId>', params.sessionId)}`
    }, this.#authObj);
  }
}

module.exports = {
  SupportAgentAnalytics
};
