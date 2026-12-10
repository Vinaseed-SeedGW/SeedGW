import { formatNumber } from '@seedgw/contracts/format';
import { SETTING_GROUPS, type SettingsOverview } from '@seedgw/contracts/settings';
import { SettingsSection } from '@/features/settings/components/settings-section';

function ReadOnlyValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm font-bold">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function SettingsReadOnly({ overview }: { overview: SettingsOverview }) {
  const { settings } = overview;

  return (
    <>
      {SETTING_GROUPS.map((group) => (
        <SettingsSection key={group.title} title={group.title}>
          <dl className="grid gap-3.5 sm:grid-cols-2">
            {group.settings.map((setting) => (
              <ReadOnlyValue
                key={setting.key}
                label={setting.label}
                value={formatNumber(settings.values[setting.key])}
              />
            ))}
          </dl>
        </SettingsSection>
      ))}
    </>
  );
}
