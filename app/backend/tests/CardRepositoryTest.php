<?php

declare(strict_types=1);

namespace Recall\Tests;

use DateTimeImmutable;
use Recall\Domain\Card;
use Recall\Domain\Note;
use Recall\Domain\ValueObject\CardId;
use Recall\Domain\ValueObject\CardText;
use Recall\Domain\ValueObject\Day;
use Recall\Domain\ValueObject\Ease;
use Recall\Domain\ValueObject\Interval;
use Recall\Domain\ValueObject\NoteId;
use Recall\Domain\ValueObject\NoteIdList;
use Recall\Domain\ValueObject\TagList;
use Recall\Domain\ValueObject\Title;
use Recall\Infrastructure\Persistence\CardRepository;
use Recall\Infrastructure\Persistence\NoteRepository;
use Recall\Infrastructure\Persistence\Orm;
use Testo\Assert;
use Testo\Test;

/** Запросы к карточкам на настоящей (in-memory) базе: очередь, статистика, удаление. */
final class CardRepositoryTest
{
    #[Test]
    public function queueAndStatisticsCountTheSameDueCardsIncludingOverdue(): void
    {
        [$cards, $noteId] = $this->repositoryWithNote();
        $cards->save($this->card($noteId, '2026-06-01', 1));
        $cards->save($this->card($noteId, '2026-06-06', 1));
        $cards->save($this->card($noteId, '2026-06-07', 1));

        $today = new Day('2026-06-06');

        // Просроченная карточка (1 июня) тоже считается «на сегодня».
        Assert::same($cards->countDueOn($today), 2);
        Assert::same(\count($cards->dueOn($today)), 2);
        Assert::same($cards->countDueOn(new Day('2026-06-12')), 3);
    }

    #[Test]
    public function deletingByNoteRemovesOnlyThatNotesCards(): void
    {
        [$cards, $noteId] = $this->repositoryWithNote();
        $other = NoteId::generate();
        $cards->save($this->card($noteId, '2026-06-06', 1));
        $cards->save($this->card($noteId, '2026-06-06', 1));
        $cards->save($this->card($other, '2026-06-06', 1));

        $cards->deleteByNote($noteId);

        Assert::same($cards->count(), 1);
        Assert::same($cards->all()[0]->noteId->toString(), $other->toString());
    }

    #[Test]
    public function learnedCardsAreThoseWithAnIntervalOfAtLeastThreeWeeks(): void
    {
        [$cards, $noteId] = $this->repositoryWithNote();
        $cards->save($this->card($noteId, '2026-06-06', 20));
        $cards->save($this->card($noteId, '2026-06-06', 21));
        $cards->save($this->card($noteId, '2026-06-06', 40));

        Assert::same($cards->countWithIntervalAtLeast(21), 2);
    }

    /** @return array{CardRepository, NoteId} */
    private function repositoryWithNote(): array
    {
        $orm = Orm::boot(':memory:')->orm;
        $note = Note::create(
            Title::fromString('Spaced repetition'),
            'Review just before you forget.',
            TagList::fromStrings([]),
            new NoteIdList(),
            new DateTimeImmutable('2026-06-01'),
        );
        (new NoteRepository($orm))->save($note);

        return [new CardRepository($orm), $note->id];
    }

    private function card(NoteId $noteId, string $due, int $intervalDays): Card
    {
        return new Card(
            CardId::generate(),
            $noteId,
            CardText::fromString('Question?'),
            CardText::fromString('Answer'),
            Ease::default(),
            Interval::ofDays($intervalDays),
            new Day($due),
        );
    }
}
