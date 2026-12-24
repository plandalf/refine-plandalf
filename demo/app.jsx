async function api(path, data) {
  const r = await fetch(
    "/api/" + path,
    data
      ? {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const value = await r.json();
  if (!r.ok) throw Error(value.message);
  return value;
}
import React from "react";
import { createRoot } from "react-dom/client";
import { Refine, useList, useOne, useUpdate } from "@refinedev/core";
import { SaveButton } from "@refinedev/antd";
import { Form, Input, Menu, List, Alert } from "antd";
import { FileOutlined, SettingOutlined } from "@ant-design/icons";
import {
  BuyItem,
  CheckoutItem,
  TimerItem,
  BuyShow,
  CheckoutShow,
  TimerShow,
  PlandalfSettings,
} from "refine-plandalf";
import { validate } from "refine-plandalf/public";
const provider = {
  getApiUrl: () => "/api",
  getList: async ({ resource }) => {
    const data = await api(resource);
    return { data, total: data.length };
  },
  getOne: async ({ resource, id }) => ({
    data: await api(resource + "/" + id),
  }),
  update: async ({ resource, id, variables }) => ({
    data: await api(resource + "/" + id, variables),
  }),
};
function Pages() {
  const { result } = useList({ resource: "pages" });
  return (
    <List
      dataSource={result.data}
      renderItem={(p) => (
        <List.Item>
          <div>
            <a href={"#/pages/" + p.id}>
              {p.title} /{p.slug}
            </a>
            <br />
            <BuyShow value={p.buy} />
            <CheckoutShow value={p.inline} />
            <TimerShow value={p.timer} />
          </div>
        </List.Item>
      )}
    />
  );
}
function Editor({ id }) {
  const { result, query } = useOne({ resource: "pages", id });
  const { mutate, mutation } = useUpdate();
  if (!result || query.isFetching) return null;
  const values = { title: result.title };
  for (const k of ["buy", "inline", "timer"])
    if (result[k]) values[k] = result[k];
  return (
    <Form
      layout="vertical"
      initialValues={values}
      onFinish={(v) => {
        for (const k of ["buy", "inline", "timer"])
          v[k] = validate(k, v[k] ?? {}).data;
        mutate(
          { resource: "pages", id, values: v },
          { onSuccess: () => (location.hash = "#/") },
        );
      }}
    >
      <Form.Item label="Title" name="title" rules={[{ required: true }]}>
        <Input name="title" />
      </Form.Item>
      <BuyItem name="buy" />
      <CheckoutItem name="inline" />
      <TimerItem name="timer" />
      <SaveButton htmlType="submit" loading={mutation.isPending} />
      {mutation.isError && (
        <Alert type="error" message={mutation.error.message} />
      )}
    </Form>
  );
}
function App() {
  const [route, set] = React.useState(location.hash);
  React.useEffect(() => {
    window.onhashchange = () => set(location.hash);
  }, []);
  return (
    <Refine
      dataProvider={provider}
      accessControlProvider={{
        can: async () => ({ can: (await api("access")).owner }),
      }}
      resources={[{ name: "pages" }, { name: "plandalf" }]}
      options={{ disableTelemetry: true }}
    >
      <header>
        <strong>Aperture School</strong>
        <Menu
          mode="horizontal"
          selectedKeys={[route.includes("plandalf") ? "settings" : "pages"]}
          items={[
            {
              key: "pages",
              icon: <FileOutlined />,
              label: <a href="#/">Pages</a>,
            },
            {
              key: "settings",
              icon: <SettingOutlined />,
              label: <a href="#/plandalf">Plandalf settings</a>,
            },
          ]}
        />
      </header>
      <main>
        {route === "#/plandalf" ? (
          <PlandalfSettings />
        ) : route.startsWith("#/pages/") ? (
          <Editor key={route} id={route.split("/")[2]} />
        ) : (
          <Pages />
        )}
      </main>
    </Refine>
  );
}
createRoot(document.getElementById("root")).render(<App />);
