// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import { TextDecoder, TextEncoder } from 'util';

if (typeof window !== 'undefined') {
  // jsdom-ийн window.scrollTo default implement нь "Not implemented" throw хийдэг.
  // Энэ нь тест дээр console.error үүсгээд, далд асуудал мэт харагдуулдаг.
  window.scrollTo = jest.fn();
}

if (typeof globalThis.TextEncoder === 'undefined') {
  globalThis.TextEncoder = TextEncoder;
}

if (typeof globalThis.TextDecoder === 'undefined') {
  globalThis.TextDecoder = TextDecoder;
}
