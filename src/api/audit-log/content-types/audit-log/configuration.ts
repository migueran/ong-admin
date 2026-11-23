export default {
  kind: 'collectionType',
  collectionName: 'audit_logs',
  info: {
    singularName: 'audit-log',
    pluralName: 'audit-logs',
    displayName: 'Audit Log',
  },
  options: {
    draftAndPublish: false,
  },
  attributes: {
    movimiento_id: {
      type: 'integer',
      required: true,
    },
    before_data: {
      type: 'json',
      required: true,
    },
    after_data: {
      type: 'json',
      required: true,
    },
    changed_fields: {
      type: 'json',
      required: true,
    },
    user_id: {
      type: 'integer',
      required: true,
    },
    timestamp: {
      type: 'datetime',
      required: true,
    },
  },
};
