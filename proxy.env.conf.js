// Dev-server proxy: moi API nguoi dung nam duoi /client-api/v1/<tai nguyen> -> service so huu tai nguyen do, tranh CORS.
// Doi port bang *_HOST_PORT neu .env cua stack doi.
module.exports = [
  {
    context: ['/client-api/v1/loans'],
    target: `http://localhost:${process.env.LOAN_HOST_PORT || 8082}`,
    secure: false,
    changeOrigin: true,
  },
  {
    context: ['/client-api/v1/notifications'],
    target: `http://localhost:${process.env.NOTIFICATION_HOST_PORT || 8086}`,
    secure: false,
    changeOrigin: true,
  },
  {
    context: ['/client-api/v1/approvals'],
    target: `http://localhost:${process.env.APPROVAL_HOST_PORT || 8084}`,
    secure: false,
    changeOrigin: true,
  },
  {
    context: ['/client-api/v1/disbursements'],
    target: `http://localhost:${process.env.DISBURSEMENT_HOST_PORT || 8085}`,
    secure: false,
    changeOrigin: true,
  },
  {
    context: ['/client-api/v1/admin'],
    target: `http://localhost:${process.env.ADMIN_HOST_PORT || 8087}`,
    secure: false,
    changeOrigin: true,
  },
  {
    context: ['/client-api/v1/customers'],
    target: `http://localhost:${process.env.CUSTOMER_HOST_PORT || 8081}`,
    secure: false,
    changeOrigin: true,
  },
];
