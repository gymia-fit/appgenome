import { Card, Txt } from '../../../../src/ui';
import type { Props } from './next-class.props';

export default function NextClassPoster({ title, startsAt }: Props) {
  return (
    <Card>
      <Txt variant="display">{title}</Txt>
      <Txt muted>{startsAt}</Txt>
    </Card>
  );
}
