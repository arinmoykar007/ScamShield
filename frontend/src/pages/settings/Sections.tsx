import { Panel, Go } from '../member/Shared';
import { ui } from '../../locales/ui';
import { sections } from './settingsSections';
export function SectionCards() {
  return (
    <div className="scan-pair">
      {sections.map(([key, title, description]) => (
        <Panel key={key} title={title}>
          <p>{ui(description)}</p>
          <Go primary to={'/settings/' + key}>
            Manage settings
          </Go>
        </Panel>
      ))}
    </div>
  );
}
