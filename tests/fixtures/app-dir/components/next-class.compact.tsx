import { Row, Txt } from '../../../../src/ui';
import type { Props } from './next-class.props';

export default function NextClassCompact({ title, startsAt }: Props) {
  return (
    <Row>
      <Txt>{title}</Txt>
      <Txt muted>{startsAt}</Txt>
    </Row>
  );
}
