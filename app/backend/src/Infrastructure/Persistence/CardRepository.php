<?php

declare(strict_types=1);

namespace Recall\Infrastructure\Persistence;

use Cycle\ORM\EntityManager;
use Cycle\ORM\ORMInterface;
use Cycle\ORM\Select;
use Recall\Domain\Card;
use Recall\Domain\ValueObject\CardId;
use Recall\Domain\ValueObject\Day;
use Recall\Domain\ValueObject\NoteId;

/** Доступ к карточкам через Cycle ORM. */
final readonly class CardRepository
{
    public function __construct(private ORMInterface $orm) {}

    /** @return list<Card> */
    public function all(): array
    {
        return $this->collect((new Select($this->orm, Card::class))->orderBy('id')->fetchAll());
    }

    /** @return list<Card> */
    public function dueOn(Day $day): array
    {
        return $this->collect($this->dueBy($day)->orderBy('id')->fetchAll());
    }

    public function find(CardId $id): ?Card
    {
        foreach ((new Select($this->orm, Card::class))->where('id', $id->toString())->fetchAll() as $card) {
            if ($card instanceof Card) {
                return $card;
            }
        }

        return null;
    }

    public function count(): int
    {
        return (new Select($this->orm, Card::class))->count();
    }

    /** Сколько карточек пора показать к этому дню включительно (вместе с просроченными). */
    public function countDueOn(Day $day): int
    {
        return $this->dueBy($day)->count();
    }

    /**
     * Единое правило «пора показать»: срок наступил в этот день или раньше
     * (просроченные тоже). Им пользуются и очередь, и статистика.
     *
     * @return Select<object>
     */
    private function dueBy(Day $day): Select
    {
        return (new Select($this->orm, Card::class))->where('due', '<=', $day->value);
    }

    /** Сколько карточек с интервалом не меньше заданного числа дней. */
    public function countWithIntervalAtLeast(int $days): int
    {
        return (new Select($this->orm, Card::class))->where('interval', '>=', $days)->count();
    }

    /** Удалить все карточки заметки одним запросом — без них заметку можно удалять. */
    public function deleteByNote(NoteId $noteId): void
    {
        $this->orm->getSource(Card::class)->getDatabase()
            ->delete('cards', ['note_id' => $noteId->toString()])
            ->run();
    }

    public function save(Card $card): void
    {
        (new EntityManager($this->orm))->persist($card)->run();
    }

    public function delete(Card $card): void
    {
        (new EntityManager($this->orm))->delete($card)->run();
    }

    /**
     * @param  iterable<mixed> $rows
     * @return list<Card>
     */
    private function collect(iterable $rows): array
    {
        $cards = [];
        foreach ($rows as $row) {
            if ($row instanceof Card) {
                $cards[] = $row;
            }
        }

        return $cards;
    }
}
