import React from "react";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { nativeTabsTheme } from "@/theme/nativeTabs";

export default function CoachTabsLayout() {
  return (
    <NativeTabs {...nativeTabsTheme}>
      <NativeTabs.Trigger name="dashboard">
        <NativeTabs.Trigger.Label>Panel</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "chart.bar", selected: "chart.bar.fill" }}
          md="bar_chart"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="students">
        <NativeTabs.Trigger.Label>Alumnos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person.2", selected: "person.2.fill" }}
          md="people"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="templates/index">
        <NativeTabs.Trigger.Label>Plantillas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "doc.text.image", selected: "doc.text.image.fill" }}
          md="assignment"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Label>Ajustes</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "gearshape", selected: "gearshape.fill" }}
          md="settings"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
