import { BasePage } from './BasePage';

export class DialogsPage extends BasePage {
  protected readonly path = 'dialogs';

  readonly alertButton = this.page.getByTestId('alert-button');
  readonly confirmButton = this.page.getByTestId('confirm-button');
  readonly promptButton = this.page.getByTestId('prompt-button');
  readonly result = this.page.getByTestId('dialog-result');
  readonly newTabLink = this.page.getByTestId('new-tab-link');
  readonly popupButton = this.page.getByTestId('popup-button');
  readonly openModalButton = this.page.getByTestId('open-modal');
  readonly modal = this.page.getByRole('dialog');
  readonly closeModalButton = this.page.getByTestId('close-modal');
  readonly backdrop = this.page.getByTestId('modal-backdrop');
  readonly tooltipHost = this.page.getByTestId('tooltip-host');
  readonly tooltip = this.page.getByRole('tooltip');
  readonly hoverMenu = this.page.getByTestId('hover-menu');
  readonly menuItems = this.hoverMenu.getByRole('menuitem');
  readonly menuResult = this.page.getByTestId('menu-result');
}
