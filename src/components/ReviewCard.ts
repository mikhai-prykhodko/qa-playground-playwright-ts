import { BaseComponent } from './BaseComponent';

/**
 * A review. Replies use the same markup and test id (review-card nested in review-card),
 * so this card's own fields take the FIRST match: in DOM order that is the card itself,
 * its replies come after it.
 */
export class ReviewCard extends BaseComponent {
  readonly author = this.root.getByTestId('review-author').first();
  readonly text = this.root.getByTestId('review-text').first();
  readonly rating = this.root.getByTestId('rating').first();
  readonly staffBadge = this.root.getByTestId('review-staff').first();
  readonly helpfulButton = this.root.getByTestId('helpful-button');
  readonly replies = this.root.getByTestId('review-replies').getByTestId('review-card');

  reply(index: number): ReviewCard {
    return new ReviewCard(this.replies.nth(index));
  }

  /** "Helpful (12)" → 12 */
  async helpfulCount(): Promise<number> {
    return Number(((await this.helpfulButton.textContent()) ?? '').replace(/\D/g, ''));
  }
}
