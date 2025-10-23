export type Address = {
  id: string;
  line1: string;
  city: string;
  country: string;
  is_default: boolean;
};

export type PaymentMethodStatus = 'active' | 'inactive' | 'requires_action';

export type PaymentMethod = {
  id: string;
  type: 'card';
  last4: string;
  is_default: boolean;
  status?: PaymentMethodStatus;
};

type State = {
  addresses: Address[];
  methods: PaymentMethod[];
};

const state: State = {
  addresses: [],
  methods: [],
};

function cloneAddress(address: Address): Address {
  return { ...address };
}

function cloneMethod(method: PaymentMethod): PaymentMethod {
  return { ...method };
}

function ensureDefaultAddress() {
  if (state.addresses.length === 0) {
    return;
  }
  if (!state.addresses.some((address) => address.is_default)) {
    state.addresses[0].is_default = true;
  }
}

function ensureDefaultMethod() {
  if (state.methods.length === 0) {
    return;
  }
  if (!state.methods.some((method) => method.is_default)) {
    state.methods[0].is_default = true;
  }
}

export function devListAddresses(): Address[] {
  return state.addresses.map(cloneAddress);
}

export function devListMethods(): PaymentMethod[] {
  return state.methods.map(cloneMethod);
}

type AddressInput = {
  line1: string;
  city: string;
  country: string;
  is_default?: boolean;
};

type PaymentMethodInput = {
  type: 'card';
  last4: string;
  is_default?: boolean;
  status?: PaymentMethodStatus;
};

function randomId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function devAddAddress(input: AddressInput): Address {
  const address: Address = {
    id: randomId('adr'),
    line1: input.line1,
    city: input.city,
    country: input.country,
    is_default: Boolean(input.is_default),
  };

  if (address.is_default) {
    state.addresses.forEach((item) => {
      item.is_default = false;
    });
  }

  state.addresses.push(address);
  ensureDefaultAddress();

  return cloneAddress(address);
}

export function devAddMethod(input: PaymentMethodInput): PaymentMethod {
  const method: PaymentMethod = {
    id: randomId('pm'),
    type: 'card',
    last4: input.last4,
    is_default: Boolean(input.is_default),
    status: input.status ?? 'active',
  };

  if (method.is_default) {
    state.methods.forEach((item) => {
      item.is_default = false;
    });
  }

  state.methods.push(method);
  ensureDefaultMethod();

  return cloneMethod(method);
}

export function devRemoveAddress(id: string) {
  state.addresses = state.addresses.filter((address) => address.id !== id);
  ensureDefaultAddress();
}

export function devRemoveMethod(id: string) {
  state.methods = state.methods.filter((method) => method.id !== id);
  ensureDefaultMethod();
}

export function devSetDefaultAddress(id: string) {
  state.addresses.forEach((address) => {
    address.is_default = address.id === id;
  });
  ensureDefaultAddress();
}

export function devSetDefaultMethod(id: string) {
  state.methods.forEach((method) => {
    method.is_default = method.id === id;
  });
  ensureDefaultMethod();
}

export function __resetDevAccountStore() {
  state.addresses = [];
  state.methods = [];
}
