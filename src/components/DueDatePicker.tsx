import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { type LocalDate } from '@/tasks/Task';
import { dueDateOptions, monthDay } from '@/tasks/todayTasks';
import { type Month, monthGrid, monthOf, monthTitle, shiftMonth } from '@/time/monthGrid';
import { parseLocalDate } from '@/time/localDate';
import { useTheme } from '@/theme/useTheme';

import { AppText } from './AppText';
import { ChoiceChips } from './ChoiceChips';
import { Icon } from './Icon';

const PICK = 'pick';
const WEEKDAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const dayNameFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

type Props = {
  today: LocalDate;
  selected: LocalDate | null;
  onSelect: (date: LocalDate | null) => void;
};

/** Quick due-date chips, then "Pick a date" for a month calendar reaching any future day. */
export function DueDatePicker({ today, selected, onSelect }: Props) {
  const [isPicking, setIsPicking] = useState(false);
  const [month, setMonth] = useState<Month>(monthOf(selected ?? today));
  const quick = dueDateOptions(today);
  const isQuick = quick.some((option) => option.value === selected);
  const pickLabel = selected !== null && !isQuick ? monthDay(selected) : 'Pick a date';
  return (
    <View style={styles.picker}>
      <ChoiceChips
        label="Due"
        choices={[...quick, { label: pickLabel, value: PICK }]}
        selected={isPicking || !isQuick ? PICK : selected}
        onSelect={(choice) => {
          setIsPicking(choice === PICK);
          if (choice !== PICK) onSelect(choice);
        }}
      />
      {isPicking ? (
        <Calendar
          today={today}
          month={month}
          selected={selected}
          onMonth={setMonth}
          onPick={(date) => {
            onSelect(date);
            setIsPicking(false);
          }}
        />
      ) : null}
    </View>
  );
}

type CalendarProps = {
  today: LocalDate;
  month: Month;
  selected: LocalDate | null;
  onMonth: (month: Month) => void;
  onPick: (date: LocalDate) => void;
};

function Calendar({ today, month, selected, onMonth, onPick }: CalendarProps) {
  const palette = useTheme();
  // Due dates are never in the past, so the calendar never shows a month before this one.
  const isThisMonth = month <= monthOf(today);
  return (
    <View>
      <View style={styles.header}>
        <MonthButton
          label="Previous month"
          icon="chevronLeft"
          disabled={isThisMonth}
          onPress={() => onMonth(shiftMonth(month, -1))}
        />
        <AppText weight="semibold" size={15}>
          {monthTitle(month)}
        </AppText>
        <MonthButton
          label="Next month"
          icon="chevronRight"
          onPress={() => onMonth(shiftMonth(month, 1))}
        />
      </View>
      <View style={styles.week}>
        {WEEKDAY_INITIALS.map((initial, index) => (
          <AppText key={index} muted size={12} style={styles.cell}>
            {initial}
          </AppText>
        ))}
      </View>
      {monthGrid(month).map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((day, dayIndex) => {
            if (day === null) return <View key={dayIndex} style={styles.cell} />;
            const isPast = day < today;
            const isSelected = day === selected;
            return (
              <Pressable
                key={day}
                accessibilityRole="button"
                accessibilityLabel={dayNameFormat.format(parseLocalDate(day))}
                accessibilityState={{ disabled: isPast, selected: isSelected }}
                disabled={isPast}
                onPress={() => onPick(day)}
                style={[
                  styles.cell,
                  styles.day,
                  isSelected && { backgroundColor: palette.accent },
                  day === today && !isSelected && { borderWidth: 1.5, borderColor: palette.ink },
                ]}
              >
                <AppText
                  size={14}
                  muted={isPast}
                  style={[isPast && styles.past, isSelected && { color: palette.onBrand }]}
                >
                  {Number(day.slice(8))}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

type MonthButtonProps = {
  label: string;
  icon: 'chevronLeft' | 'chevronRight';
  disabled?: boolean;
  onPress: () => void;
};

function MonthButton({ label, icon, disabled = false, onPress }: MonthButtonProps) {
  const palette = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.monthButton, disabled && styles.past]}
    >
      <Icon name={icon} color={palette.accent} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  picker: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row' },
  cell: { flex: 1, textAlign: 'center' },
  day: { aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 99 },
  past: { opacity: 0.4 },
});
