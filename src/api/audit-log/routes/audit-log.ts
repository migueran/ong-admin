export default {
  'audit-log': {
    type: 'collectionType',
    controllerName: 'audit-log',
    routes: [
      {
        method: 'GET',
        path: '/audit-logs',
        handler: 'audit-log.find',
      },
      {
        method: 'GET',
        path: '/audit-logs/:id',
        handler: 'audit-log.findOne',
      },
    ],
  },
};
