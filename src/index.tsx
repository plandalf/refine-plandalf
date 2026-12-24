import { useContext } from "react";
import {
  AccessControlContext,
  useCan,
  useOne,
  useUpdate,
} from "@refinedev/core";
import {
  Alert,
  Button,
  Checkbox,
  Form,
  Input,
  Select,
  Spin,
  Typography,
} from "antd";
import {
  controls,
  names,
  descriptions,
  validate,
  modes,
  note,
  settings,
  type Shop,
  type Values,
  type Kind,
} from "./options.js";

type Props = { name: string };
const choices = (items: Values) =>
  Object.entries(items).map(([value, label]) => ({ value, label }));
function Group({ name, kind }: Props & { kind: Kind }) {
  const form = Form.useFormInstance();
  const primary = kind === "timer" ? "timer" : "link";
  return (
    <section>
      <Typography.Title level={4}>{names[kind]}</Typography.Title>
      <Typography.Paragraph type="secondary">
        {descriptions[kind]}
      </Typography.Paragraph>
      {controls[kind].map((c) => (
        <Form.Item
          key={c.key}
          name={[name, c.key]}
          label={c.title}
          extra={c.help}
          initialValue={c.initial}
          dependencies={c.key === primary ? [] : [[name, primary]]}
          rules={[
            {
              validator: async (_, value) => {
                const message = validate(kind, {
                  ...form.getFieldValue(name),
                  [c.key]: value,
                }).errors[c.key];
                if (message) throw Error(message);
              },
            },
          ]}
        >
          {c.choices ? (
            <Select options={choices(c.choices)} />
          ) : (
            <Input name={name + "." + c.key} />
          )}
        </Form.Item>
      ))}
    </section>
  );
}
export const BuyItem = (p: Props) => <Group {...p} kind="buy" />;
export const CheckoutItem = (p: Props) => <Group {...p} kind="inline" />;
export const TimerItem = (p: Props) => <Group {...p} kind="timer" />;
type Show = { value?: Values | null };
function Summary({ kind, value }: Show & { kind: Kind }) {
  const { data, errors } = validate(kind, value ?? {});
  if (!data) return null;
  if (Object.keys(errors).length)
    return <Alert type="error" message={Object.values(errors)[0]} />;
  return (
    <span>
      {names[kind]} ·{" "}
      {controls[kind]
        .map((c) => c.choices?.[data[c.key]] ?? data[c.key])
        .filter(Boolean)
        .join(" · ")}
    </span>
  );
}
export const BuyShow = (p: Show) => <Summary {...p} kind="buy" />;
export const CheckoutShow = (p: Show) => <Summary {...p} kind="inline" />;
export const TimerShow = (p: Show) => <Summary {...p} kind="timer" />;
export function PlandalfSettings({
  resource = "plandalf",
  id = 1,
}: {
  resource?: string;
  id?: number | string;
}) {
  const provider = useContext(AccessControlContext);
  const permission = useCan({ resource, action: "edit", params: { id } });
  if (permission.isLoading) return <Spin />;
  if (!provider.can || !permission.data?.can)
    return <Alert type="error" message="Access denied" />;
  return <SettingsForm key={resource + ":" + id} resource={resource} id={id} />;
}
function SettingsForm({
  resource,
  id,
}: {
  resource: string;
  id: number | string;
}) {
  const { query, result } = useOne({ resource, id });
  const { mutate, mutation } = useUpdate();
  if (query.isLoading) return <Spin />;
  if (query.isError)
    return <Alert type="error" message={query.error.message} />;
  const shop = result as Shop | undefined;
  return (
    <Form
      layout="vertical"
      initialValues={{
        host: shop?.host ?? "admin.plandalf.dev",
        mode: shop?.mode ?? "live",
        everywhere: shop?.everywhere ?? false,
      }}
      onFinish={(values) => mutate({ resource, id, values: settings(values) })}
    >
      <Typography.Title level={2}>Plandalf settings</Typography.Title>
      <Form.Item
        name="host"
        label="Plandalf host"
        extra="Deadline timers need your shop’s own Plandalf host."
        rules={[
          {
            validator: async (_, host) => {
              settings({ host });
            },
          },
        ]}
      >
        <Input name="host" />
      </Form.Item>
      <Form.Item name="mode" label="Mode" extra={note}>
        <Select options={choices(modes)} />
      </Form.Item>
      <Form.Item name="everywhere" valuePropName="checked">
        <Checkbox>Load on every page</Checkbox>
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={mutation.isPending}>
        Save
      </Button>
      {mutation.isError && (
        <Alert type="error" message={mutation.error.message} />
      )}
      {mutation.isSuccess && <Alert type="success" message="Settings saved" />}
    </Form>
  );
}
