import { Card, Txt } from '../../../../src/ui';
import type { Props } from './next-class.props';

export default function NextClass({ title, startsAt }: Props) {
  return (
    <Card>
      <Txt variant="title">{title}</Txt>
      <Txt muted>{startsAt}</Txt>
    </Card>
  );
}
