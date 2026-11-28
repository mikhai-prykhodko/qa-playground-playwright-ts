import { step } from '@utils/step';

import { BasePage } from './BasePage';

/**
 * Uses user-facing locators — the recommended default when the markup is accessible:
 * fields by their <label>, the button by role + name. Texts come from the market context,
 * so the same page object works in every language.
 */
export class LoginPage extends BasePage {
  protected readonly path = 'login';

  readonly form = this.page.getByTestId('login-form');
  readonly username = this.form.getByLabel(this.ctx.texts.login.username, { exact: true });
  readonly password = this.form.getByLabel(this.ctx.texts.login.password, { exact: true });
  readonly submit = this.form.getByRole('button', { name: this.ctx.texts.login.submit });
  readonly error = this.form.getByRole('alert');

  @step((username: string, _password: string) => `Log in as ${username || '(empty)'}`)
  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
