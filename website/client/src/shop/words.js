// The words and addresses the shared pages (bag, checkout, account) need from this shop.
import config from '../../../shop.config.js';

export default {
  id: config.id, name: config.name, prefix: config.orderPrefix,
  shop: '/frames', shopLabel: 'See the frames', path: slug => '/frames/' + slug,
  kind: (colour, size) => `${colour}, ${/^\+/.test(size) ? 'strength ' + size : size.toLowerCase()}`,
  bag: 'Your bag', bagEmpty: 'Nothing in here yet', bagEmptyMore: 'Pairs you add wait here, even after you close the page.',
  thanks: 'Thank you. We are looking into it.',
  signTitle: 'Good to see you', signMore: 'See where your orders are, and find the pairs you saved.',
  joinTitle: 'Make an account', joinMore: 'Your address is filled in at the checkout, and your orders and saved pairs stay in one place.',
  trackTitle: 'Where are my glasses?',
};
