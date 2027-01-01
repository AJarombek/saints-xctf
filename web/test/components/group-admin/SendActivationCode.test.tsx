/**
 * Unit tests for sending an activation code for a group to an email address.
 * @author Andrew Jarombek
 * @since 1/1/2027
 */

import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import SendActivationCode from '../../../src/components/group-admin/SendActivationCode';
import { answerWith, requests, setupApiStore } from '../../test-utils/apiStore';
import { button, click, renderPage } from '../../test-utils/formPages';
import { clickRetry, closeAlert, expectRequests, failed, group, loadGroups } from './groupAdminPage';

const SEND = 'Send Activation Code';
const EMAIL = 'sam@example.com';

const SENT = `Activation code sent to ${EMAIL}!`;
const NOT_CREATED = /^An unexpected error occurred while creating a new activation code\./;
const NOT_EMAILED =
  /^An unexpected error occurred while sending the new activation code to the email address entered\./;

const emailed = { status: 200, data: { added: true, emailed: true } };
const notEmailed = { status: 200, data: { added: true, emailed: false } };
const request = { method: 'post', url: 'activation_code/', data: { email: EMAIL, group_id: 7 } };

const emailInput = (): HTMLInputElement => document.querySelector('input[name="email"]');

// A styled box is shown instead of the checkbox, which is hidden
const approval = (): HTMLInputElement => document.querySelector('input[type="checkbox"]');
const clickApproval = (): void => {
  fireEvent.click(approval().nextElementSibling);
};

const enterEmail = (value: string): void => {
  fireEvent.change(emailInput(), { target: { value } });
};

const enterApprovedEmail = (): void => {
  enterEmail(EMAIL);
  clickApproval();
};

const shownMessages = (): string[] =>
  Object.entries({ SENT, NOT_CREATED, NOT_EMAILED })
    .filter(([, message]) => screen.queryByText(message))
    .map(([name]) => name);

const expectEmptyForm = (): void => {
  expect(emailInput().value).toBe('');
  expect(approval()).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
};

describe('SendActivationCode', () => {
  setupApiStore();

  beforeEach(() => {
    loadGroups();
    renderPage(<SendActivationCode groupId={group.id} />);
  });

  it('emails a code for the group, says so and clears the form', async () => {
    answerWith(emailed);
    enterApprovedEmail();
    click(SEND);

    await screen.findByText(SENT);
    expect(shownMessages()).toEqual(['SENT']);
    expect(requests).toEqual([request]);
    expectEmptyForm();

    // The next email needs its own approval
    enterEmail('alex@example.com');
    expect(approval().checked).toBe(false);
    expect(button(SEND).disabled).toBe(true);
  });

  it('says what the email gives access to', () => {
    enterEmail(EMAIL);

    const message = document.querySelector('[data-cypress="approvalMessage"]').textContent;
    expect(message).toContain("access to the Example Team team and Men's Cross Country group.");
  });

  it.each(['sam', 'sam@example', 'sam@example.c', '@example.com', 'sam @example.com', ''])(
    'cannot be sent to the invalid email "%s"',
    (email) => {
      enterEmail(EMAIL);
      expect(button(SEND)).toBeTruthy();

      enterEmail(email);
      expect(approval()).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    }
  );

  it('cannot be sent without approval', async () => {
    enterEmail(EMAIL);
    expect(button(SEND).disabled).toBe(true);
    click(SEND);

    clickApproval();
    expect(approval().checked).toBe(true);
    expect(button(SEND).disabled).toBe(false);

    clickApproval();
    expect(approval().checked).toBe(false);
    expect(button(SEND).disabled).toBe(true);
    click(SEND);
    await expectRequests(0);
  });

  it('is only sent once when the button is clicked twice', async () => {
    answerWith(emailed);
    enterApprovedEmail();
    click(SEND);

    expect(button('Sending').disabled).toBe(true);
    expect(button('Reset').disabled).toBe(true);
    click('Sending');

    await screen.findByText(SENT);
    await expectRequests(1);
  });

  it.each([
    ['created', 'NOT_CREATED', NOT_CREATED, failed],
    ['emailed', 'NOT_EMAILED', NOT_EMAILED, notEmailed]
  ])('shows an error and keeps the form when the code is not %s', async (_step, name, error, answer) => {
    answerWith(answer, emailed);
    enterApprovedEmail();
    click(SEND);

    await screen.findByText(error);
    expect(shownMessages()).toEqual([name]);
    expect(emailInput().value).toBe(EMAIL);
    expect(approval().checked).toBe(true);
    await expectRequests(1);

    click(SEND);
    await screen.findByText(SENT);
    expect(shownMessages()).toEqual(['SENT']);
    expect(requests).toEqual([request, request]);
    expectEmptyForm();
  });

  it.each([
    ['created', NOT_CREATED, failed],
    ['emailed', NOT_EMAILED, notEmailed]
  ])('can close the error that the code was not %s', async (_step, error, answer) => {
    answerWith(answer);
    enterApprovedEmail();
    click(SEND);
    await screen.findByText(error);

    closeAlert();
    expect(shownMessages()).toEqual([]);
    expect(emailInput().value).toBe(EMAIL);
  });

  it('can be retried from the error that the code was not emailed', async () => {
    answerWith(notEmailed, failed);
    enterApprovedEmail();
    click(SEND);
    await screen.findByText(NOT_EMAILED);

    clickRetry();
    await screen.findByText(NOT_CREATED);
    expect(shownMessages()).toEqual(['NOT_CREATED']);
    expect(requests).toEqual([request, request]);
  });

  it('clears the form without sending anything when it is reset', async () => {
    enterApprovedEmail();
    click('Reset');
    expectEmptyForm();

    enterEmail(EMAIL);
    expect(approval().checked).toBe(false);
    await expectRequests(0);
  });
});
