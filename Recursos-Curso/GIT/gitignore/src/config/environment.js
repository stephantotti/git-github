const config = {
  development: {
    apiUrl: 'http://localhost:3000',
    debug: true
  },
  production: {
    apiUrl: 'https://api.production.com',
    debug: false
  }
};

export default config[process.env.NODE_ENV || 'development'];
