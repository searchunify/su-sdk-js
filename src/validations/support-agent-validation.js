const Joi = require('joi');

const commonParams = {
  startDate: Joi.string().trim().optional(),
  endDate: Joi.string().trim().optional(),
  datePreset: Joi.string().valid(
    'last7Days', 'last30Days', 'last6Weeks', 'last90Days', 'last6Months', 'lastYear'
  ).optional(),
  granularity: Joi.string().valid('day', 'week', 'month', 'daily', 'weekly', 'monthly').optional(),
  agentIds: Joi.alternatives().try(
    Joi.string().trim(),
    Joi.array().items(Joi.string().trim())
  ).optional()
};

const getAgentsValidation = Joi.object().keys({});

const getKpisValidation = Joi.object().keys({ ...commonParams });

const getTrendsValidation = Joi.object().keys({ ...commonParams });

const getOutcomeDistributionValidation = Joi.object().keys({ ...commonParams });

const getSankeyValidation = Joi.object().keys({ ...commonParams });

// /sentiment/overview and /sentiment/trend read the same date/agent params as the other
// support-agent routes (the trend also honours granularity, like /trends/*).
const getSentimentValidation = Joi.object().keys({ ...commonParams });

const OUTCOME_VALUES = [
  'deflected', 'non_deflected', 'live_agent', 'case_created', 'negative_feedback', 'unsuccessful'
];
const SENTIMENT_VALUES = ['positive', 'neutral', 'negative'];
const OVERALL_FEEDBACK_VALUES = ['1', '2', '3', '4', '5'];

/** One value, a comma-separated list of values, or an array of values (joined on the wire). */
const oneOrListOf = (values) => Joi.alternatives().try(
  Joi.string().trim().pattern(new RegExp(`^(${values.join('|')})(,(${values.join('|')}))*$`)),
  Joi.array().items(Joi.string().valid(...values))
);

// GET /sessions (the Chat Logs table): every filter the analytics service reads — outcome,
// sentiment and overall feedback compose with AND and accept several values, search matches
// conversation id or email, conversationId/email/user narrow one field each.
const getSessionsValidation = Joi.object().keys({
  ...commonParams,
  outcome: oneOrListOf(OUTCOME_VALUES).optional(),
  sentiment: oneOrListOf(SENTIMENT_VALUES).optional(),
  overallFeedback: Joi.alternatives().try(
    Joi.string().trim().pattern(/^[1-5](,[1-5])*$/),
    Joi.array().items(Joi.string().valid(...OVERALL_FEEDBACK_VALUES), Joi.number().integer().min(1).max(5))
  ).optional(),
  page: Joi.number().integer().min(1).optional(),
  pageSize: Joi.number().integer().min(1).optional(),
  sortBy: Joi.string().valid('timestamp', 'duration', 'outcome').optional(),
  sortOrder: Joi.string().valid('asc', 'desc').optional(),
  search: Joi.string().trim().optional(),
  conversationId: Joi.string().trim().optional(),
  email: Joi.string().trim().optional(),
  user: Joi.string().trim().optional(),
  // export=true switches the route to the CSV download mode (MAX_EXPORT_PAGE_SIZE applies)
  export: Joi.boolean().optional()
});

const getSessionTranscriptValidation = Joi.object().keys({
  sessionId: Joi.string().trim().required()
});

module.exports = {
  getAgentsValidation,
  getKpisValidation,
  getTrendsValidation,
  getOutcomeDistributionValidation,
  getSankeyValidation,
  getSentimentValidation,
  getSessionsValidation,
  getSessionTranscriptValidation
};
