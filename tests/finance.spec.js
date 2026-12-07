import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { mount, flushPromises } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import WithdrawalBadge from "@/components/pages/finance/WithdrawalBadge.vue";
import RefundDrawer from "@/components/pages/finance/RefundDrawer.vue";
import { validateRefund, parseMoneyToCents } from "@/utils/finance";

const mocks = vi.hoisted(() => ({ post: vi.fn(), get: vi.fn(), toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));
vi.mock("@/utils/api", () => ({ default: { post: mocks.post, get: mocks.get } }));
vi.mock("vue-toastification", () => ({ useToast: () => mocks.toast }));

// Dados fictícios. Prazo de 12/12/2026 23:59:59 em São Paulo.
const DEADLINE = "2026-12-13T02:59:59.999Z";
const inWindow = { eligible: true, contractedAt: "2026-12-05T17:22:00Z", deadline: DEADLINE, daysRemaining: 5, kind: "contract" };
const renewal = { eligible: false, contractedAt: "2026-11-18T13:12:00Z", deadline: "2026-11-26T02:59:59.999Z", daysRemaining: 0, kind: "renewal" };
const charge = (overrides = {}) => ({
  chargeId: "ch_test_1",
  invoiceId: "in_test_1",
  invoiceNumber: "INV-0185",
  clinicId: "c1",
  clinicName: "Clínica Teste",
  amount: 49700,
  amountRefunded: 0,
  availableToRefund: 49700,
  status: "paid",
  paidAt: "2026-12-05T17:22:00Z",
  card: { type: "card", brand: "visa", last4: "4242" },
  billingReason: "subscription_create",
  duplicateOf: null,
  refundable: true,
  withdrawal: inWindow,
  ...overrides,
});

describe("WithdrawalBadge", () => {
  const text = (withdrawal, props = {}) => mount(WithdrawalBadge, { props: { withdrawal, ...props } });

  it("dentro do prazo mostra dias restantes e data limite", () => {
    const wrapper = text(inWindow);
    expect(wrapper.text()).toBe("Dentro dos 7 dias — restam 5 dias (até 12/12)");
    expect(wrapper.classes()).toContain("tone-success");
    expect(wrapper.attributes("aria-label")).toContain("CDC art. 49");
  });

  it("último dia e 1 dia restante", () => {
    expect(text({ ...inWindow, daysRemaining: 0 }).text()).toContain("último dia");
    expect(text({ ...inWindow, daysRemaining: 1 }).text()).toContain("resta 1 dia");
  });

  it("renovação, prazo encerrado e sem cobrança", () => {
    expect(text(renewal).text()).toBe("Renovação — fora do prazo legal");
    expect(text({ ...renewal, kind: "contract" }).text()).toBe("Prazo legal encerrado em 25/11");
    expect(text(null).text()).toBe("Sem cobrança ainda");
    expect(text(renewal).classes()).toContain("tone-neutral");
  });

  it("modo compacto usa o texto curto", () => {
    const wrapper = text(inWindow, { compact: true });
    expect(wrapper.text()).toBe("No prazo · restam 5 dias");
    expect(wrapper.attributes("title")).toContain("até 12/12");
    expect(wrapper.attributes("title")).toContain("restam 5 dias");
  });
});

describe("validateRefund", () => {
  const form = (overrides = {}) => ({ reason: "withdrawal", mode: "full", amountInput: "", note: "", confirmed: true, ...overrides });

  it("converte valores em reais para centavos", () => {
    expect(parseMoneyToCents("R$ 1.234,56")).toBe(123456);
    expect(parseMoneyToCents("150")).toBe(15000);
    expect(parseMoneyToCents("12.5")).toBe(1250);
    expect(parseMoneyToCents("abc")).toBeNull();
  });

  it("dentro do prazo, total, sem nota é válido", () => {
    const result = validateRefund(form(), charge());
    expect(result).toMatchObject({ valid: true, amount: 49700, noteRequired: false, withinWithdrawal: true });
  });

  it("nota obrigatória fora do prazo e com motivo Outro", () => {
    expect(validateRefund(form({ reason: "duplicate" }), charge({ withdrawal: renewal })).errors.note).toBeTruthy();
    expect(validateRefund(form({ reason: "other" }), charge()).errors.note).toBe("Descreva o motivo.");
  });

  it("valor parcial acima do disponível é recusado", () => {
    const partial = charge({ amountRefunded: 10000, availableToRefund: 39700 });
    expect(validateRefund(form({ mode: "partial", amountInput: "397,01" }), partial).errors.amount).toMatch(/máximo/);
    expect(validateRefund(form({ mode: "partial", amountInput: "0" }), partial).errors.amount).toBeTruthy();
    expect(validateRefund(form({ mode: "partial", amountInput: "397,00" }), partial)).toMatchObject({ valid: true, amount: 39700 });
  });

  it("exige confirmação", () => {
    expect(validateRefund(form({ confirmed: false }), charge()).errors.confirmed).toBeTruthy();
  });
});

describe("RefundDrawer", () => {
  const wrappers = [];
  const open = (props = {}) => {
    const wrapper = mount(RefundDrawer, { props: { charge: charge(), ...props }, global: { stubs: { teleport: true } } });
    wrappers.push(wrapper);
    return wrapper;
  };
  const submit = (wrapper) => wrapper.get('[data-test="submit"]');

  beforeEach(() => {
    setActivePinia(createPinia());
    mocks.post.mockReset();
    mocks.post.mockResolvedValue({ data: { refund: { id: "re_1", amount: 49700, status: "succeeded" }, cancellation: { ok: true } } });
    Object.values(mocks.toast).forEach((fn) => fn.mockReset());
  });
  afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()));

  it("botão só habilita após confirmar; envia total com idempotência", async () => {
    const wrapper = open();
    expect(wrapper.text()).toContain("Dentro do prazo de arrependimento (CDC art. 49)");
    expect(submit(wrapper).attributes("disabled")).toBeDefined();
    await wrapper.get('[data-test="confirm"]').setValue(true);
    expect(submit(wrapper).attributes("disabled")).toBeUndefined();
    await submit(wrapper).trigger("click");
    await flushPromises();

    expect(mocks.post).toHaveBeenCalledTimes(1);
    const [url, payload, config] = mocks.post.mock.calls[0];
    expect(url).toBe("/finance/charges/ch_test_1/refunds");
    expect(payload).toEqual({ reason: "withdrawal", amount: 49700, cancelSubscription: true, note: "", confirmed: true });
    expect(config.headers["X-Request-Id"]).toMatch(/.{8,}/);
    expect(wrapper.emitted("refunded")).toHaveLength(1);
    expect(mocks.toast.success).toHaveBeenCalled();
  });

  it("fora do prazo: nota obrigatória bloqueia o envio até ser preenchida", async () => {
    const wrapper = open({ charge: charge({ billingReason: "subscription_cycle", withdrawal: renewal }) });
    expect(wrapper.text()).toContain("Fora do prazo de 7 dias");
    expect(wrapper.text()).toContain("obrigatória");
    await wrapper.get('[data-test="confirm"]').setValue(true);
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Obrigatória fora do prazo legal");

    await wrapper.get('[data-test="note"]').setValue("Cliente pediu por telefone.");
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post).toHaveBeenCalledTimes(1);
    expect(mocks.post.mock.calls[0][1]).toMatchObject({ reason: "customer_request", note: "Cliente pediu por telefone.", cancelSubscription: false });
  });

  it("parcial: valor acima do disponível mostra erro; valor válido vai em centavos", async () => {
    const wrapper = open();
    await wrapper.get('input[name="refund-mode"][value="partial"]').setValue(true);
    await wrapper.get('[data-test="amount"]').setValue("600,00");
    await wrapper.get('[data-test="confirm"]').setValue(true);
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("O valor máximo é");

    await wrapper.get('[data-test="amount"]').setValue("R$ 150,00");
    expect(submit(wrapper).text()).toContain("150,00");
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post.mock.calls[0][1].amount).toBe(15000);
  });

  it("motivo Outro exige nota mesmo dentro do prazo", async () => {
    const wrapper = open();
    await wrapper.get('input[name="refund-reason"][value="other"]').setValue(true);
    await wrapper.get('[data-test="confirm"]').setValue(true);
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Descreva o motivo.");
  });

  it("duplicidade: mostra a cobrança gêmea e escolhe o motivo", () => {
    const twin = charge({ chargeId: "ch_twin", invoiceNumber: "INV-0188" });
    const wrapper = open({ charge: charge({ withdrawal: renewal, duplicateOf: "ch_twin" }), twin });
    expect(wrapper.get('input[name="refund-reason"][value="duplicate"]').element.checked).toBe(true);
    expect(wrapper.text()).toContain("Cobrança gêmea encontrada");
    expect(wrapper.text()).toContain("INV-0188");
  });

  it("erro da Stripe aparece no formulário e repetição usa a mesma chave", async () => {
    mocks.post.mockRejectedValueOnce({ response: { status: 502, data: { message: "Stripe recusou o reembolso: Charge has already been refunded." } } });
    const wrapper = open();
    await wrapper.get('[data-test="confirm"]').setValue(true);
    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(wrapper.get('[role="alert"]').text()).toContain("Charge has already been refunded.");
    expect(wrapper.emitted("refunded")).toBeUndefined();

    await submit(wrapper).trigger("click");
    await flushPromises();
    expect(mocks.post.mock.calls[1][2].headers["X-Request-Id"]).toBe(mocks.post.mock.calls[0][2].headers["X-Request-Id"]);
  });
});
