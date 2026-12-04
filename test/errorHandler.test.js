const assert = require('node:assert/strict');
const { test } = require('node:test');
const errorHandler = require('../middleware/errorHandler');

function createResponse(renderError) {
  return {
    headersSent: false,
    statusCode: 200,
    body: null,
    contentType: null,
    locals: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    render(view, locals, callback) {
      this.view = view;
      this.renderLocals = locals;
      callback(renderError, 'rendered error page');
      return this;
    },
    type(contentType) {
      this.contentType = contentType;
      return this;
    },
    send(body) {
      this.body = body;
      return this;
    }
  };
}

test('preserves valid client error status codes without exposing internal messages', () => {
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    for (const err of [
      Object.assign(new Error('private details'), { status: 401 }),
      Object.assign(new Error('private details'), { statusCode: 413 }),
      Object.assign(new Error('private details'), { status: 503 })
    ]) {
      const res = createResponse();
      errorHandler(err, {}, res, () => assert.fail('next should not be called'));

      assert.equal(res.statusCode, err.status || err.statusCode);
      assert.equal(
        res.renderLocals.message,
        res.statusCode >= 500
          ? 'Something went wrong. Please try again later.'
          : 'Sorry, we could not complete that request.'
      );
      assert.equal(res.body, 'rendered error page');
      assert.equal(res.renderLocals.message.includes('private details'), false);
    }
  } finally {
    console.error = originalConsoleError;
  }
});

test('uses a generic 500 response for invalid status codes', () => {
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const res = createResponse();
    errorHandler(Object.assign(new Error('private details'), { status: 200 }), {}, res, () => {});

    assert.equal(res.statusCode, 500);
    assert.equal(res.renderLocals.message, 'Something went wrong. Please try again later.');
  } finally {
    console.error = originalConsoleError;
  }
});

test('sends a plain-text fallback and logs if rendering the error page fails', () => {
  const originalConsoleError = console.error;
  const renderError = new Error('template failure');
  let loggedError;
  console.error = (err) => { loggedError = err; };

  try {
    const res = createResponse(renderError);
    errorHandler(Object.assign(new Error('request failure'), { status: 404 }), {}, res, () => {});

    assert.equal(loggedError, renderError);
    assert.equal(res.statusCode, 404);
    assert.equal(res.contentType, 'text');
    assert.equal(res.body, 'Something went wrong. Please try again later.');
  } finally {
    console.error = originalConsoleError;
  }
});
