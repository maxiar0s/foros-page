// Karma configuration — Semana 8 (DSY2205)
// Genera coverage/foro/lcov.info para SonarQube (ejecución local, sin Docker).
module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine', '@angular-devkit/build-angular'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
      require('@angular-devkit/build-angular/plugins/karma')
    ],
    client: { jasmine: {}, clearContext: false },
    jasmineHtmlReporter: { suppressAll: true },
    coverageReporter: {
      dir: require('path').join(__dirname, './coverage/foro'),
      subdir: '.',
      reporters: [
        { type: 'html' },
        { type: 'lcovonly' },
        { type: 'text-summary' },
        { type: 'text' }
      ],
      check: {
        global: { statements: 80, branches: 80, functions: 80, lines: 80 }
      }
    },
    reporters: ['progress', 'kjhtml', 'coverage'],
    customLaunchers: {
      ChromeHeadlessNoSandbox: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-software-rasterizer']
      }
    },
    browsers: ['ChromeHeadlessNoSandbox'],
    restartOnFileChange: false,
    singleRun: true
  });
};
