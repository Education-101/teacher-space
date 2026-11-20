export interface User {
  id: number;
  name: string;
  email: string; // the sign-in name
  role: 'TEACHER' | 'STUDENT' | 'PARENT' | 'ADMIN' | 'SUPER_ADMIN';
  schoolId: number | null;
  teacherId: number | null;
  mustChangePassword: boolean;
}

type Named = { id: number; name: string };
export type Room = { id: number; name: string; code: string | null };
export type Status = 'PRESENT' | 'ABSENT' | 'LATE';

/** One of the teacher's lessons on a day. */
export interface DayLesson {
  id: number; // the timetable entry
  week: 'EVERY' | 'A' | 'B';
  startTime: string;
  endTime: string;
  class: Named;
  subject: Named;
  classroom: Room | null;
  students: number;
  taken: boolean;
  absent: number;
  late: number;
}

export interface Day {
  date: string;
  week: 'A' | 'B';
  isToday: boolean;
  /** false until the school publishes its timetable from the desktop app */
  published: boolean;
  lessons: DayLesson[];
}

export interface LessonStudent {
  id: number;
  name: string;
  status: Status | null;
  note: string | null;
  exclusion: { id: number; reason: string } | null;
}

export interface Lesson {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  class: Named;
  subject: Named;
  classroom: Room | null;
  canMark: boolean;
  taken: boolean;
  students: LessonStudent[];
}

export interface RoomWithEquipment extends Room {
  equipment: { name: string; quantity: number }[];
}

export interface Report {
  id: number;
  equipment: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'FIXED';
  reply: string | null;
  createdAt: string;
  updatedAt: string;
  hasPhoto: boolean;
  classroom: Room;
}

export interface Notice {
  id: number;
  kind: 'ABSENCE' | 'LATE' | 'EXCLUSION' | 'REPORT';
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}
