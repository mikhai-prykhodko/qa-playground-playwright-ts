import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  protected readonly path = 'login';

  get username(): Locator {
    return this.page.getByTestId('login-username');
  }
  get password(): Locator {
    return this.page.getByTestId('login-password');
  }
  get submit(): Locator {
    return this.page.getByTestId('login-submit');
  }
  get error(): Locator {
    return this.page.getByTestId('login-error');
  }

  async login(username: string, password: string) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
