import { AbilityBuilder, PureAbility } from '@casl/ability';

export type Actions = 'manage' | 'create' | 'read' | 'update' | 'delete';
export type Subjects = 
  | 'Product' 
  | 'Order' 
  | 'User' 
  | 'Review' 
  | 'Discount' 
  | 'Collection'
  | 'Inventory'
  | 'Settings'
  | 'Shipment'
  | 'Support'
  | 'Content'
  | 'all';

export type AppAbility = PureAbility<[Actions, Subjects]>;

export const defineAbilitiesFor = (role: string): AppAbility => {
  const { can, build } = new AbilityBuilder<AppAbility>(PureAbility);

  switch (role) {
    case 'admin':
      // Admins can do everything
      can('manage', 'all');
      break;

    case 'delivery':
      // Delivery staff can manage shipments and view orders
      can('manage', 'Shipment');
      can('read', 'Order');
      can('update', 'Order'); // Update order status
      break;

    case 'warehouse':
      // Warehouse staff can manage inventory and view products/orders
      can('manage', 'Inventory');
      can('read', 'Product');
      can('update', 'Product'); // Update stock levels
      can('read', 'Order');
      break;

    case 'support':
      // Support staff can view orders, users, and manage support tickets
      can('manage', 'Support');
      can('read', 'Order');
      can('read', 'User');
      can('update', 'Order'); // Handle refunds, cancellations
      can('read', 'Product');
      break;

    case 'product_manager':
      // Product managers can manage products, collections, and discounts
      can('manage', 'Product');
      can('manage', 'Collection');
      can('manage', 'Discount');
      can('read', 'Order');
      can('read', 'Inventory');
      can('manage', 'Review'); // Moderate reviews
      break;

    case 'employee':
      // Generic employees can read orders, products, inventory, and users
      can('read', 'Order');
      can('update', 'Order');
      can('read', 'Product');
      can('read', 'Inventory');
      can('update', 'Inventory');
      can('read', 'User');
      break;

    case 'content_creator':
      // Content creators can manage content-related items
      can('manage', 'Content');
      can('read', 'Product');
      can('read', 'Collection');
      can('update', 'Product'); // Update descriptions, images
      break;

    default:
      // Regular users can only read products and manage their own orders
      can('read', 'Product');
      can('read', 'Collection');
      can('read', 'Discount');
      can('create', 'Order');
      can('read', 'Order'); // Own orders only (enforced by RLS)
      can('create', 'Review');
      can('update', 'Review'); // Own reviews only (enforced by RLS)
      can('delete', 'Review'); // Own reviews only (enforced by RLS)
  }

  return build();
};
