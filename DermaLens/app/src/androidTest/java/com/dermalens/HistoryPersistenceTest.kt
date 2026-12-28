package com.dermalens

import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import com.dermalens.data.room.AnalysisSummaryEntity
import com.dermalens.data.room.DermaLensDatabase
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** TC-08: summaries persist only when inserted, and deletion removes them. */
@RunWith(AndroidJUnit4::class)
class HistoryPersistenceTest {
    private lateinit var db: DermaLensDatabase

    @Before fun setUp() {
        db = Room.inMemoryDatabaseBuilder(ApplicationProvider.getApplicationContext(), DermaLensDatabase::class.java).build()
    }

    @After fun tearDown() = db.close()

    private fun summary(ts: Long) = AnalysisSummaryEntity(
        timestamp = ts, qualityStatus = "Passed", indicatorValues = "Colour variation: Less",
        limitations = "Experimental", algorithmVersion = "test",
    )

    @Test fun deleteSingleAndAll() = runBlocking {
        val dao = db.summaryDao()
        assertEquals(0, dao.count())
        val id = dao.insert(summary(1))
        dao.insert(summary(2))
        assertEquals(2, dao.observeAll().first().size)
        dao.deleteById(id)
        assertEquals(listOf(2L), dao.observeAll().first().map { it.timestamp })
        dao.deleteAll()
        assertEquals(0, dao.count())
    }
}
