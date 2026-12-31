"use client";

import { useState, type ComponentProps, type FormEvent } from "react";
import { Field, Note, Panel, SectionTitle, inputClass } from "@/components/ui";
import { EMPTY_ADDRESS, STATES, addressErrors, tidyAddress, type Address } from "@/lib/address";

/** Delivery address. The button that submits it sits in the order panel, tied by `id`. */
export function AddressForm({ id, saved, onSubmit }: { id: string; saved: Address | null; onSubmit: (a: Address) => void }) {
  const [address, setAddress] = useState(saved ?? EMPTY_ADDRESS);
  const [errors, setErrors] = useState<Partial<Record<keyof Address, string>>>({});

  const change = (key: keyof Address, value: string) => {
    setAddress((a) => ({ ...a, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const tidy = tidyAddress(address);
    const found = addressErrors(tidy);
    setAddress(tidy);
    setErrors(found);
    const first = (Object.keys(EMPTY_ADDRESS) as (keyof Address)[]).find((k) => found[k]);
    if (first) document.getElementById(`address-${first}`)?.focus();
    else onSubmit(tidy);
  };

  const bind = (key: keyof Address, hint?: boolean) => ({
    id: `address-${key}`,
    name: key,
    value: address[key],
    onChange: (e: { target: { value: string } }) => change(key, e.target.value),
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] || hint ? `address-${key}-note` : undefined,
    className: inputClass,
  });
  const text = (key: keyof Address, label: string, props: ComponentProps<"input"> = {}, hint?: string) => (
    <Field id={`address-${key}`} label={label} hint={hint} error={errors[key]}>
      <input type="text" maxLength={120} {...props} {...bind(key, Boolean(hint))} />
    </Field>
  );

  return (
    <Panel aria-labelledby={`${id}-title`}>
      <SectionTitle id={`${id}-title`}>Delivery address</SectionTitle>
      <Note className="mt-2">Kept in this browser only and never sent. As this is a demo, a made-up address is fine.</Note>
      <form id={id} noValidate onSubmit={submit} className="mt-6 grid gap-5 sm:grid-cols-2">
        {text("name", "Full name", { autoComplete: "name" })}
        {text("phone", "Mobile number", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 20 }, "10 digits")}
        <div className="sm:col-span-2">{text("line1", "House number and street", { autoComplete: "address-line1" })}</div>
        <div className="sm:col-span-2">{text("line2", "Area or landmark (optional)", { autoComplete: "address-line2" })}</div>
        {text("pin", "PIN code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 7 })}
        {text("city", "City or town", { autoComplete: "address-level2" })}
        <div className="sm:col-span-2">
          <Field id="address-state" label="State" error={errors.state}>
            <select autoComplete="address-level1" {...bind("state")}>
              <option value="">Choose a state</option>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Panel>
  );
}
